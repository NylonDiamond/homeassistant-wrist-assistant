"""Reolink talk over Baichuan: the ADPCM encoder, the BcMedia frame, the
talk ability reply and the device identifier rule (``reolink_talk.py``)."""

from __future__ import annotations

import importlib.util
import struct
import sys
import types
from pathlib import Path

import pytest

_PATH = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "reolink_talk.py"


@pytest.fixture
def mod():
    saved = dict(sys.modules)
    try:
        for name in ("homeassistant", "homeassistant.core"):
            sys.modules.setdefault(name, types.ModuleType(name))
        sys.modules["homeassistant.core"].HomeAssistant = type("HomeAssistant", (), {})
        spec = importlib.util.spec_from_file_location("wa_reolink_talk_under_test", _PATH)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        yield module
    finally:
        for key in list(sys.modules):
            if key not in saved:
                del sys.modules[key]
        sys.modules.update(saved)


def test_a_block_holds_its_samples(mod) -> None:
    encoder = mod.AdpcmEncoder(1024)
    assert encoder.samples_per_block == 1025
    pcm = struct.pack("<1025h", *([1000] * 1025))
    blocks = encoder.encode(pcm + b"\x00\x00" * 10)
    assert len(blocks) == 1
    # 4 header bytes and two codes a byte.
    assert len(blocks[0]) == 4 + 1024 // 2
    assert struct.unpack("<h", blocks[0][:2])[0] == 1000
    # The rest waits for the next call, then flush pads it.
    last = encoder.flush()
    assert len(last) == 1 and len(last[0]) == 516
    assert encoder.flush() == []


def test_silence_stays_small(mod) -> None:
    block = mod.AdpcmEncoder(1024).encode(b"\x00\x00" * 1025)[0]
    assert set(block[4:]) <= {0x00, 0x08, 0x80, 0x88}


def test_an_odd_block_length_is_refused(mod) -> None:
    with pytest.raises(ValueError):
        mod.AdpcmEncoder(1023)


def test_the_frame(mod) -> None:
    frame = mod.bcmedia_frame(b"\x01" * 516)
    assert frame[:4] == b"01wb"
    size, size2, sub, half = struct.unpack("<HHHH", frame[4:12])
    assert size == size2 == 520
    assert sub == 0x0100 and half == 2
    assert len(frame) % 8 == 0
    assert frame[12 : 12 + 516] == b"\x01" * 516


def test_the_talk_ability(mod) -> None:
    reply = """<?xml version="1.0" encoding="UTF-8" ?><body><TalkAbility version="1.1">
    <duplexList><duplex>FDX</duplex></duplexList>
    <audioStreamModeList><audioStreamMode>followVideoStream</audioStreamMode></audioStreamModeList>
    <audioConfigList><audioConfig><priority>0</priority><audioType>adpcm</audioType>
    <sampleRate>16000</sampleRate><samplePrecision>16</samplePrecision>
    <lengthPerEncoder>1024</lengthPerEncoder><soundTrack>mono</soundTrack></audioConfig></audioConfigList>
    </TalkAbility></body>"""
    assert mod.parse_ability(reply) == {
        "duplex": "FDX",
        "audio_stream_mode": "followVideoStream",
        "sample_rate": 16000,
        "length_per_encoder": 1024,
    }
    assert mod.parse_ability(reply.replace("adpcm", "aac")) is None
    assert mod.parse_ability(reply.replace(">1024<", ">1023<")) is None
    assert mod.parse_ability("not xml") is None


def test_the_config_names_the_channel(mod) -> None:
    body = mod.TALK_CONFIG_XML.format(
        channel=3, duplex="FDX", audio_stream_mode="followVideoStream", sample_rate=16000, length_per_encoder=1024
    )
    assert "<channelId>3</channelId>" in body and "<sampleRate>16000</sampleRate>" in body


def test_device_identifiers(mod) -> None:
    # A camera behind an NVR: the NVR's uid, then the camera's.
    assert mod.channel_key("9527000HWDMLEJQ8_95270008W5J71MRX") == ("95270008W5J71MRX", None)
    # A channel without a uid.
    assert mod.channel_key("9527000HWDMLEJQ8_ch3") == (None, 3)
    # The host itself.
    assert mod.channel_key("9527000HWDMLEJQ8") == (None, None)
