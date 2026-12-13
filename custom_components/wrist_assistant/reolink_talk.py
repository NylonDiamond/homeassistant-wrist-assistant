"""Talk to a Reolink camera's speaker over Reolink's own protocol (Baichuan).

A Reolink NVR passes no RTSP talk-back line for its channels, so go2rtc
cannot reach a doorbell behind one (home-assistant/core#196950). The Reolink
app talks through the NVR over Baichuan instead, and so does this module:
it opens its own connection to the NVR (or camera) with the login Home
Assistant's Reolink integration keeps, and plays a clip on one channel's
speaker. The official integration and its library are never touched; this
only uses the library's connection and encryption. App repo contract:
``docs/doorbell_plan_2026-12.md``.

The talk messages (cmd 10 ability, 201 start, 202 audio, 11 stop), the IMA
ADPCM encoder and the BcMedia framing follow reolink_aio pull request #219 by
albert-canfield (MIT licence). Once reolink_aio ships talk itself, this
module should call it instead.
"""

from __future__ import annotations

import asyncio
import logging
import struct
import time
from collections.abc import Callable
from typing import Any
from xml.etree import ElementTree as XML

from homeassistant.core import HomeAssistant

_LOGGER = logging.getLogger(__name__)

REOLINK = "reolink"
# A connection with nothing to say is closed after this many seconds, so it
# never holds one of the NVR's login sessions for long.
IDLE_CLOSE_S = 120.0
# How long a channel's answer holds: a yes, and a no or a failure.
ABILITY_HOLD_S = 6 * 3600.0
ABILITY_RETRY_S = 300.0
CONNECT_TIMEOUT_S = 20.0
# The longest clip played, in seconds of audio.
MAX_CLIP_S = 60

TALK_LEAD = 0.25  # seconds of audio kept buffered in the camera ahead of playback
TALK_MAX_IN_FLIGHT = 16  # unacknowledged audio frames before waiting on the camera
TALK_ACK_TIMEOUT = 5.0
TALK_PLAYOUT_MARGIN = 1.5  # the camera plays about 1 s behind; stopping earlier cuts off the end

BCMEDIA_ADPCM_MAGIC = b"01wb"
BCMEDIA_ADPCM_SUB_MAGIC = 0x0100
BCMEDIA_ADPCM_HALF_BLOCK = 2

BINARY_EXTENSION_XML = """<?xml version="1.0" encoding="UTF-8" ?>
<Extension version="1.1">
<binaryData>1</binaryData>
<channelId>{channel}</channelId>
</Extension>
"""

TALK_CONFIG_XML = """<?xml version="1.0" encoding="UTF-8" ?>
<body>
<TalkConfig version="1.1">
<channelId>{channel}</channelId>
<duplex>{duplex}</duplex>
<audioStreamMode>{audio_stream_mode}</audioStreamMode>
<audioConfig>
<audioType>adpcm</audioType>
<sampleRate>{sample_rate}</sampleRate>
<samplePrecision>16</samplePrecision>
<lengthPerEncoder>{length_per_encoder}</lengthPerEncoder>
<soundTrack>mono</soundTrack>
</audioConfig>
</TalkConfig>
</body>
"""

_STEP_TABLE: tuple[int, ...] = (
    7, 8, 9, 10, 11, 12, 13, 14, 16, 17,
    19, 21, 23, 25, 28, 31, 34, 37, 41, 45,
    50, 55, 60, 66, 73, 80, 88, 97, 107, 118,
    130, 143, 157, 173, 190, 209, 230, 253, 279, 307,
    337, 371, 408, 449, 494, 544, 598, 658, 724, 796,
    876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066,
    2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358,
    5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899,
    15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767,
)  # fmt: skip
_INDEX_TABLE: tuple[int, ...] = (-1, -1, -1, -1, 2, 4, 6, 8)


class TalkError(Exception):
    """The camera could not take the clip."""


# MARK: Pure parts


class AdpcmEncoder:
    """Streaming IMA ADPCM encoder producing DVI-4 blocks.

    A block is a 4 byte header (first sample as i16 LE, step index, 0) and
    then ``length_per_encoder`` 4-bit codes, two a byte, the first in the high
    nibble, so it holds ``length_per_encoder + 1`` samples. The step index
    carries over between blocks. PCM short of a block waits for the next
    ``encode``, or ``flush`` pads it with silence.
    """

    def __init__(self, length_per_encoder: int = 1024) -> None:
        if length_per_encoder <= 0 or length_per_encoder % 2:
            raise ValueError("length_per_encoder must be a positive even number")
        self.samples_per_block = length_per_encoder + 1
        self._index = 0
        self._pending = b""

    def encode(self, pcm: bytes) -> list[bytes]:
        """Encode 16 bit signed little endian mono PCM into whole blocks."""
        data = self._pending + pcm
        block_len = self.samples_per_block * 2
        count = len(data) // block_len
        self._pending = data[count * block_len :]
        return [self._block(data[i * block_len : (i + 1) * block_len]) for i in range(count)]

    def flush(self) -> list[bytes]:
        """The rest of the PCM, padded with silence, as a last block."""
        pending = self._pending[: len(self._pending) // 2 * 2]
        self._pending = b""
        if not pending:
            return []
        return [self._block(pending + b"\x00" * (self.samples_per_block * 2 - len(pending)))]

    def _block(self, pcm_block: bytes) -> bytes:
        samples = struct.unpack(f"<{self.samples_per_block}h", pcm_block)
        predictor = samples[0]
        index = self._index
        block = bytearray(struct.pack("<hBB", predictor, index, 0))
        first: int | None = None
        for sample in samples[1:]:
            step = _STEP_TABLE[index]
            diff = sample - predictor
            code = 0
            if diff < 0:
                code = 8
                diff = -diff
            delta = step >> 3
            if diff >= step:
                code |= 4
                diff -= step
                delta += step
            if diff >= step >> 1:
                code |= 2
                diff -= step >> 1
                delta += step >> 1
            if diff >= step >> 2:
                code |= 1
                delta += step >> 2
            predictor = max(-32768, min(32767, predictor - delta if code & 8 else predictor + delta))
            index = max(0, min(88, index + _INDEX_TABLE[code & 7]))
            if first is None:
                first = code
            else:
                block.append((first << 4) | code)
                first = None
        self._index = index
        return bytes(block)


def bcmedia_frame(block: bytes) -> bytes:
    """One ADPCM block in a BcMedia "01wb" audio frame, padded to 8 bytes."""
    size = len(block) + 4
    frame = (
        BCMEDIA_ADPCM_MAGIC
        + struct.pack("<HHHH", size, size, BCMEDIA_ADPCM_SUB_MAGIC, BCMEDIA_ADPCM_HALF_BLOCK)
        + block
    )
    return frame + b"\x00" * (-len(frame) % 8)


def parse_ability(xml_text: str) -> dict[str, Any] | None:
    """A TalkAbility (cmd 10) reply, or None without an ADPCM audio config."""
    try:
        root = XML.fromstring(xml_text)
    except XML.ParseError:
        return None
    for config in root.findall(".//audioConfig"):
        if config.findtext("audioType") != "adpcm":
            continue
        modes = [mode.text for mode in root.findall(".//audioStreamMode") if mode.text]
        try:
            sample_rate = int(config.findtext("sampleRate", "16000"))
            length = int(config.findtext("lengthPerEncoder", "1024"))
        except ValueError:
            return None
        if sample_rate <= 0 or length <= 0 or length % 2:
            return None
        return {
            "duplex": root.findtext(".//duplex", "FDX"),
            "audio_stream_mode": "followVideoStream" if "followVideoStream" in modes or not modes else modes[0],
            "sample_rate": sample_rate,
            "length_per_encoder": length,
        }
    return None


def channel_key(identifier: str) -> tuple[str | None, int | None]:
    """What a Reolink device identifier names: a camera uid behind a host,
    a channel number (``<host>_ch<n>``), or neither (the host itself)."""
    _host, sep, tail = identifier.partition("_")
    if not sep or not tail:
        return None, None
    if tail.startswith("ch") and tail[2:].isdigit():
        return None, int(tail[2:])
    return tail, None


class _Session:
    """An open talk session on one channel."""

    def __init__(self, full_mess_id: int, sample_rate: int, length_per_encoder: int) -> None:
        self.full_mess_id = full_mess_id
        self.encoder = AdpcmEncoder(length_per_encoder)
        self.block_time = self.encoder.samples_per_block / sample_rate
        self.ack = asyncio.Event()
        self.start: float | None = None
        self.sent = 0
        self.acked = 0


# MARK: One Reolink host


class ReolinkTalker:
    """Talk on one Reolink host (an NVR, a hub or a camera), over a
    connection of this module's own."""

    def __init__(self, hass: HomeAssistant, entry_id: str, config: dict[str, Any], ffmpeg: Callable[[], str]) -> None:
        self._hass = hass
        self.entry_id = entry_id
        self._config = dict(config)
        self._ffmpeg = ffmpeg
        self._api: Any = None
        self._connecting = asyncio.Lock()
        self._channel_locks: dict[int, asyncio.Lock] = {}
        self._sessions: dict[int, _Session] = {}
        self._abilities: dict[int, tuple[dict[str, Any] | None, float]] = {}
        self._idle: asyncio.TimerHandle | None = None

    async def _host(self) -> Any:
        async with self._connecting:
            if self._api is not None:
                return self._api
            from reolink_aio.api import Host
            from reolink_aio.enums import ConnectionEnum

            config = self._config
            try:
                connection = ConnectionEnum(config.get("baichuan_connection", ConnectionEnum.unknown.value))
            except ValueError:
                connection = ConnectionEnum.unknown
            kwargs: dict[str, Any] = {
                "port": config.get("port"),
                "use_https": config.get("use_https"),
                "bc_connection": connection,
                "bc_only": bool(config.get("baichuan_only", False)),
            }
            if config.get("baichuan_port"):
                kwargs["bc_port"] = config["baichuan_port"]
            if config.get("uid"):
                kwargs["uid"] = config["uid"]
            api = Host(config["host"], config["username"], config["password"], **kwargs)
            baichuan = api.baichuan
            # The camera acknowledges each audio frame with cmd 202 under the
            # session's message id; the library does not know that message.
            library_callback = baichuan._push_callback

            def push_callback(cmd_id: int, data: bytes, len_header: int, payload: bytes) -> None:
                if cmd_id == 202:
                    mess_id = int.from_bytes(data[12:16], byteorder="little")
                    for session in self._sessions.values():
                        if session.full_mess_id == mess_id:
                            session.acked += 1
                            session.ack.set()
                    return
                library_callback(cmd_id, data, len_header, payload)

            baichuan._push_callback = push_callback
            try:
                async with asyncio.timeout(CONNECT_TIMEOUT_S):
                    await api.get_host_data()
            except BaseException:
                await self._logout(api)
                raise
            self._api = api
            return api

    def _touch(self) -> None:
        """Close the connection once it has been idle for a while."""
        if self._idle is not None:
            self._idle.cancel()
        self._idle = self._hass.loop.call_later(IDLE_CLOSE_S, lambda: self._hass.async_create_task(self.close(idle=True)))

    async def close(self, *, idle: bool = False) -> None:
        if idle and (self._sessions or any(lock.locked() for lock in self._channel_locks.values())):
            self._touch()
            return
        if self._idle is not None:
            self._idle.cancel()
            self._idle = None
        api, self._api = self._api, None
        if api is not None:
            await self._logout(api)

    @staticmethod
    async def _logout(api: Any) -> None:
        try:
            await api.logout()
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug("Reolink talk logout failed: %s", err)

    async def channel(self, camera_uid: str | None, number: int | None) -> int | None:
        """The channel of a camera on this host."""
        api = await self._host()
        self._touch()
        channels = list(getattr(api, "channels", []) or [])
        if number is not None:
            return number if number in channels else None
        if camera_uid is None:
            return channels[0] if len(channels) == 1 else (0 if 0 in channels else None)
        for channel in channels:
            try:
                if api.camera_uid(channel) == camera_uid:
                    return channel
            except Exception as err:  # noqa: BLE001
                _LOGGER.debug("Reolink talk: no uid for channel %s: %s", channel, err)
        return None

    async def ability(self, channel: int) -> dict[str, Any] | None:
        """The audio a channel's speaker takes, or None when it has none."""
        held = self._abilities.get(channel)
        now = time.monotonic()
        if held is not None and now - held[1] < (ABILITY_HOLD_S if held[0] else ABILITY_RETRY_S):
            return held[0]
        api = await self._host()
        self._touch()
        # An NVR answers the talk ability for every channel, speaker or not:
        # the library's two_way_audio flag says which cameras have one.
        try:
            speaker = bool(api.supported(channel, "two_way_audio"))
        except Exception:  # noqa: BLE001
            speaker = False
        if not speaker:
            self._abilities[channel] = (None, now)
            return None
        try:
            reply = await api.baichuan.send(cmd_id=10, channel=channel)
            found = parse_ability(reply if isinstance(reply, str) else str(reply))
        except Exception as err:  # noqa: BLE001 (a channel without a speaker answers with an error)
            _LOGGER.debug("Reolink talk ability of channel %s: %s", channel, err)
            found = None
        self._abilities[channel] = (found, now)
        return found

    async def play(self, channel: int, path: str) -> None:
        """Play an audio file on a channel's speaker; returns once it has played."""
        lock = self._channel_locks.setdefault(channel, asyncio.Lock())
        async with lock:
            ability = await self.ability(channel)
            if ability is None:
                raise TalkError("this camera has no speaker Home Assistant can reach")
            api = await self._host()
            command = [
                self._ffmpeg(), "-hide_banner", "-loglevel", "error", "-i", path, "-vn", "-ac", "1",
                "-ar", str(ability["sample_rate"]), "-t", str(MAX_CLIP_S), "-f", "s16le", "pipe:1",
            ]  # fmt: skip
            process = await asyncio.create_subprocess_exec(
                *command,
                stdin=asyncio.subprocess.DEVNULL,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
            )
            assert process.stdout is not None
            talking = False
            try:
                chunk = await process.stdout.read(8192)
                if chunk:
                    await self._start(api, channel, ability)
                    talking = True
                while chunk:
                    await self._send(api, channel, chunk)
                    chunk = await process.stdout.read(8192)
                if await process.wait() != 0:
                    raise TalkError("the clip could not be read")
            except BaseException:
                if process.returncode is None:
                    process.kill()
                    await process.wait()
                if talking:
                    await self._stop(api, channel, wait=False)
                raise
            if talking:
                await self._stop(api, channel, wait=True)
            self._touch()

    async def _start(self, api: Any, channel: int, ability: dict[str, Any]) -> None:
        from reolink_aio.exceptions import ApiError

        baichuan = api.baichuan
        body = TALK_CONFIG_XML.format(channel=channel, **ability)
        try:
            await baichuan.send(cmd_id=201, channel=channel, body=body)
        except ApiError as err:
            if err.rspCode not in (421, 422):
                raise
            # A talk session is still open; reset it once and try again.
            await baichuan.send(cmd_id=11, channel=channel)
            try:
                await baichuan.send(cmd_id=201, channel=channel, body=body)
            except ApiError as retry:
                if retry.rspCode in (421, 422):
                    raise TalkError("someone else is talking on this camera") from retry
                raise
        # Every frame of the session uses one message id; the camera acknowledges each with it.
        baichuan._mess_id = (baichuan._mess_id + 1) % 16777216
        full_mess_id = (baichuan._mess_id << 8) + channel + 1
        self._sessions[channel] = _Session(full_mess_id, ability["sample_rate"], ability["length_per_encoder"])

    async def _send(self, api: Any, channel: int, pcm: bytes) -> None:
        session = self._sessions[channel]
        for block in session.encoder.encode(pcm):
            await self._send_block(api, channel, session, block)

    async def _send_block(self, api: Any, channel: int, session: _Session, block: bytes) -> None:
        from reolink_aio.baichuan.util import HEADER_MAGIC

        now = time.monotonic()
        if session.start is None or now > session.start + session.sent * session.block_time:
            session.start = now - session.sent * session.block_time
        delay = session.start + session.sent * session.block_time - TALK_LEAD - now
        if delay > 0:
            await asyncio.sleep(delay)
        if session.sent - session.acked >= TALK_MAX_IN_FLIGHT:
            try:
                async with asyncio.timeout(TALK_ACK_TIMEOUT):
                    while session.sent - session.acked >= TALK_MAX_IN_FLIGHT:
                        session.ack.clear()
                        await session.ack.wait()
            except TimeoutError as err:
                raise TalkError("the camera stopped taking audio") from err
        baichuan = api.baichuan
        payload = bcmedia_frame(block)
        ext = baichuan._aes_encrypt(BINARY_EXTENSION_XML.format(channel=channel).encode("utf8"))
        header = (
            bytes.fromhex(HEADER_MAGIC)
            + (202).to_bytes(4, byteorder="little")
            + (len(ext) + len(payload)).to_bytes(4, byteorder="little")
            + session.full_mess_id.to_bytes(4, byteorder="little")
            + bytes.fromhex("00001464")
            + len(ext).to_bytes(4, byteorder="little")
        )
        await baichuan._connect_if_needed()
        await baichuan._connection.send_without_wait(header + ext + payload, 202)
        session.sent += 1

    async def _stop(self, api: Any, channel: int, *, wait: bool) -> None:
        session = self._sessions.get(channel)
        try:
            if session is not None and wait:
                for block in session.encoder.flush():
                    await self._send_block(api, channel, session, block)
                if session.start is not None:
                    playout = session.start + session.sent * session.block_time + TALK_PLAYOUT_MARGIN - time.monotonic()
                    if playout > 0:
                        await asyncio.sleep(playout)
        finally:
            self._sessions.pop(channel, None)
            try:
                await api.baichuan.send(cmd_id=11, channel=channel)
            except Exception as err:  # noqa: BLE001
                _LOGGER.debug("Reolink talk stop on channel %s: %s", channel, err)


# MARK: The home's Reolink cameras


class ReolinkTalk:
    """Which cameras can talk over Baichuan, and playing clips on them."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        self._talkers: dict[str, ReolinkTalker] = {}
        self._starting: dict[str, asyncio.Task[None]] = {}

    def _ffmpeg(self) -> str:
        try:
            from homeassistant.components.ffmpeg import get_ffmpeg_manager

            return get_ffmpeg_manager(self._hass).binary
        except Exception:  # noqa: BLE001
            return "ffmpeg"

    def _target_keys(self, camera_entity_id: str) -> tuple[str, dict[str, Any], str | None, int | None] | None:
        """The Reolink config entry and channel key of a camera entity."""
        from homeassistant.helpers import device_registry as dr
        from homeassistant.helpers import entity_registry as er

        entry = er.async_get(self._hass).async_get(camera_entity_id)
        if entry is None or entry.platform != REOLINK or entry.device_id is None:
            return None
        device = dr.async_get(self._hass).async_get(entry.device_id)
        if device is None:
            return None
        identifier = next((ident for domain, ident in device.identifiers if domain == REOLINK), None)
        if identifier is None:
            return None
        config_entry = self._hass.config_entries.async_get_entry(entry.config_entry_id) if entry.config_entry_id else None
        if config_entry is None or config_entry.domain != REOLINK:
            return None
        data = dict(config_entry.data)
        if not data.get("host") or not data.get("username") or data.get("password") is None:
            return None
        camera_uid, number = channel_key(identifier)
        return config_entry.entry_id, data, camera_uid, number

    def _talker(self, entry_id: str, data: dict[str, Any]) -> ReolinkTalker:
        talker = self._talkers.get(entry_id)
        if talker is None:
            talker = ReolinkTalker(self._hass, entry_id, data, self._ffmpeg)
            self._talkers[entry_id] = talker
        return talker

    async def _resolve(self, camera_entity_id: str) -> tuple[ReolinkTalker, int] | None:
        keys = self._target_keys(camera_entity_id)
        if keys is None:
            return None
        entry_id, data, camera_uid, number = keys
        talker = self._talker(entry_id, data)
        channel = await talker.channel(camera_uid, number)
        return None if channel is None else (talker, channel)

    def is_reolink(self, camera_entity_id: str) -> bool:
        """Whether a camera is a Reolink one this module may try."""
        return self._target_keys(camera_entity_id) is not None

    async def can_talk(self, camera_entity_id: str) -> bool:
        """Whether the camera's speaker takes audio over Baichuan."""
        try:
            target = await self._resolve(camera_entity_id)
            if target is None:
                return False
            talker, channel = target
            return await talker.ability(channel) is not None
        except Exception as err:  # noqa: BLE001 (no talk when the host cannot say)
            _LOGGER.debug("Reolink talk check of %s failed: %s", camera_entity_id, err)
            return False

    async def play(self, camera_entity_id: str, path: str) -> None:
        target = await self._resolve(camera_entity_id)
        if target is None:
            raise TalkError("this camera is not a Reolink camera Home Assistant can reach")
        talker, channel = target
        await talker.play(channel, path)

    async def async_shutdown(self) -> None:
        for talker in list(self._talkers.values()):
            await talker.close()
        self._talkers.clear()
