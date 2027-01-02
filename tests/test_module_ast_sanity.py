"""Static sanity checks over every module in the integration.

These need no Home Assistant and run in milliseconds, so they sit in front of
the live HTTP suite. They exist because ``py_compile`` is not enough: the
first thing they guard is a decorator that silently attaches to the wrong
definition (a ``@dataclass`` left stranded above a function after code was
inserted between it and its class), which compiles fine and then makes the
whole integration fail to import on the HA box with a traceback that only
the Supervisor's container log ever sees.
"""

from __future__ import annotations

import ast
import re
from pathlib import Path

import pytest

_PKG = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_MODULES = sorted(p for p in _PKG.glob("*.py"))

# Decorators that only make sense on a class.
_CLASS_ONLY_DECORATORS = {"dataclass"}


def _decorator_name(node: ast.expr) -> str:
    if isinstance(node, ast.Call):
        node = node.func
    if isinstance(node, ast.Attribute):
        return node.attr
    if isinstance(node, ast.Name):
        return node.id
    return ""


@pytest.mark.parametrize("path", _MODULES, ids=[p.name for p in _MODULES])
def test_class_only_decorators_sit_on_classes(path: Path) -> None:
    tree = ast.parse(path.read_text(), filename=str(path))
    offenders: list[str] = []
    for node in ast.walk(tree):
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            for dec in node.decorator_list:
                if _decorator_name(dec) in _CLASS_ONLY_DECORATORS:
                    offenders.append(f"{path.name}:{node.lineno} @{_decorator_name(dec)} on def {node.name}")
    assert not offenders, "\n".join(offenders)


@pytest.mark.parametrize("path", _MODULES, ids=[p.name for p in _MODULES])
def test_module_parses(path: Path) -> None:
    ast.parse(path.read_text(), filename=str(path))


def _function_source(module: str, name: str) -> str:
    source = (_PKG / module).read_text()
    tree = ast.parse(source, filename=module)
    found = [
        node
        for node in ast.walk(tree)
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)) and node.name == name
    ]
    assert len(found) == 1, f"{module}: {name} is missing or defined twice"
    return ast.get_source_segment(source, found[0]) or ""


def test_the_sync_op_records_the_caller_s_ack_and_stamps_the_pull() -> None:
    """Both are wire contract, and neither can be checked without a real box.

    ``applied_token`` on the pull is the only way an iPhone owner's panel row
    ever goes green: the phone holds no long-poll, so it never gets the
    request the watch acks on. ``set_last_sync`` is what makes
    ``watch_status.last_sync_seconds`` a number rather than null. Dropping
    either fails nothing at import time and nothing on the watch, which is why
    it is asserted here.
    """
    body = _function_source("wa_v2_views.py", "_op_complications_sync")
    for expected in ("applied_token", "set_applied_token", "set_last_sync"):
        assert expected in body, f"_op_complications_sync no longer calls {expected}"


def test_the_move_status_op_reads_and_stamps_nothing() -> None:
    """The preset move calls this op signed as the watch, before and after
    every create, to learn what is live and what the watch has applied. If it
    ever stamped the pull or wrote a report, the panel would show a sync the
    watch never made and the watch's own reports could be overwritten. The
    op must stay read-only, and it must keep answering the two fields the
    move's proof rests on."""
    body = _function_source("wa_v2_views.py", "_op_complications_move_status")
    for forbidden in (
        "set_last_sync",
        "set_applied_token",
        "set_occupied",
        "set_presets",
        "set_pages",
        "store.save",
        "store.delete",
        "acknowledge_forgotten",
    ):
        assert forbidden not in body, f"_op_complications_move_status calls {forbidden}"
    for expected in ("applied_token", "owner_token", "is_forgotten", "include_deleted"):
        assert expected in body, f"_op_complications_move_status no longer reads {expected}"


def test_the_setup_orphan_sweep_cannot_fail_setup() -> None:
    """The sweep is housekeeping. An exception out of it used to fail
    ``async_setup_entry``, taking notifications and cameras down over a
    complication tidy-up, so the call must sit inside a try with a handler."""
    source = (_PKG / "__init__.py").read_text()
    tree = ast.parse(source, filename="__init__.py")
    [setup] = [
        node
        for node in ast.walk(tree)
        if isinstance(node, ast.AsyncFunctionDef) and node.name == "async_setup_entry"
    ]

    def calls_sweep(node: ast.AST) -> bool:
        return any(
            isinstance(n, ast.Call)
            and isinstance(n.func, ast.Attribute)
            and n.func.attr == "release_orphans"
            for n in ast.walk(node)
        )

    assert calls_sweep(setup), "async_setup_entry no longer sweeps orphans"
    guarded = [
        node
        for node in ast.walk(setup)
        if isinstance(node, ast.Try)
        and node.handlers
        and any(calls_sweep(stmt) for stmt in node.body)
    ]
    assert guarded, "release_orphans in async_setup_entry is not inside try/except"


def test_a_failed_setup_shuts_the_coordinator_down() -> None:
    """The coordinator subscribes to state changes in its constructor. Home
    Assistant runs a failed setup's on_unload callbacks, so its shutdown must
    be registered before setup can fail: the statement right after the
    coordinator is made, ahead of the first await (R5-084)."""
    source = (_PKG / "__init__.py").read_text()
    tree = ast.parse(source, filename="__init__.py")
    [setup] = [
        node
        for node in ast.walk(tree)
        if isinstance(node, ast.AsyncFunctionDef) and node.name == "async_setup_entry"
    ]
    body = [n for n in setup.body if not (isinstance(n, ast.Expr) and isinstance(n.value, ast.Constant))]
    assert ast.unparse(body[0]) == "coordinator = DeltaCoordinator(hass)"
    assert ast.unparse(body[1]) == "entry.async_on_unload(coordinator.async_shutdown)"
    assert "_drop_runtime_data" in ast.unparse(setup), "a failed setup leaves its data in hass.data"


def test_the_iphone_complication_capability_is_advertised() -> None:
    """The app pulls its lock screen records only when it sees this.

    Registered unconditionally at setup, like ``custom_complications``, so a
    loaded integration always reports it and the app never has to guess from a
    version number.
    """
    source = (_PKG / "__init__.py").read_text()
    assert 'register_capability("custom_complications_iphone")' in source


def test_the_slot_per_shape_capability_is_advertised() -> None:
    """The iPhone app checks this before moving presets as per-shape documents.

    A slot holds one document per shape from this version on, which the create
    batch enforces as a (slot, shape) pair rather than a slot. An app that sent
    the second document to a server without the fix would get a slot conflict
    on it and leave the move half done, so the app asks first. Registered
    unconditionally at setup, like the other complication capabilities.
    """
    source = (_PKG / "__init__.py").read_text()
    assert 'register_capability("custom_complications_slot_per_shape")' in source


def _ts_constant(relative: str, name: str) -> int:
    """One `export const NAME = <int>;` out of a panel source file."""
    path = Path(__file__).resolve().parents[1] / relative
    match = re.search(rf"^export const {re.escape(name)} = (\d+);", path.read_text(), re.M)
    assert match is not None, f"{relative}: no `export const {name} = <number>;`"
    return int(match.group(1))


def _py_constant(module: str, name: str) -> int:
    """One module-level `NAME = <int>` out of the integration, read without
    importing it: const.py pulls in nothing, but neither does ast."""
    source = (_PKG / module).read_text()
    tree = ast.parse(source, filename=module)
    for node in tree.body:
        if isinstance(node, ast.Assign) and any(
            isinstance(t, ast.Name) and t.id == name for t in node.targets
        ):
            assert isinstance(node.value, ast.Constant) and isinstance(node.value.value, int)
            return node.value.value
        if (
            isinstance(node, ast.AnnAssign)
            and isinstance(node.target, ast.Name)
            and node.target.id == name
            and isinstance(node.value, ast.Constant)
            and isinstance(node.value.value, int)
        ):
            return node.value.value
    raise AssertionError(f"{module}: no int constant named {name}")


def test_the_panel_s_size_footer_uses_the_caps_home_assistant_enforces() -> None:
    """The watch config editors' footer measures each document against these.
    They used to say 250,000 bytes, a figure from the phone's old sync to the
    watch, and called a 472 KB page config close to a limit it had passed.
    Then they said 2 MB for pages, which Home Assistant accepted and the watch
    could not store: a 1 MB page config crashed it, so the cap became 900 KB.
    The watch itself saves at most 700 KB of pages, so a 900 KB save was
    accepted here and refused there; the cap is now the watch's own 700 KB,
    716,800 bytes."""
    source = (_PKG / "const.py").read_text()
    tree = ast.parse(source, filename="const.py")
    caps = next(
        node.value
        for node in tree.body
        if isinstance(node, ast.AnnAssign)
        and isinstance(node.target, ast.Name)
        and node.target.id == "WATCH_CONFIG_MAX_DOCUMENT_BYTES"
    )

    def product(node: ast.expr) -> int:
        """`700 * 1024` and the like, the only shape the caps take."""
        if isinstance(node, ast.Constant) and isinstance(node.value, int):
            return node.value
        assert isinstance(node, ast.BinOp) and isinstance(node.op, ast.Mult), ast.unparse(node)
        return product(node.left) * product(node.right)

    assert isinstance(caps, ast.Dict)
    cap = {
        ast.literal_eval(key): product(value)
        for key, value in zip(caps.keys, caps.values, strict=True)
    }
    model = (
        Path(__file__).resolve().parents[1] / "frontend/src/watch-pages/model.ts"
    ).read_text()
    pages = re.search(r"^export const WATCH_PAGES_LIMIT_BYTES = 700 \* 1024;", model, re.M)
    others = re.search(r"^export const WATCH_CONFIG_LIMIT_BYTES = 256 \* 1024;", model, re.M)
    assert pages is not None and others is not None
    # The watch's pages budget (`WatchDefaultsBudgetRules` in the app).
    assert cap["pages"] == 700 * 1024 == 716_800
    for kind in ("behavior", "menus", "voice", "status_pages", "control_center"):
        assert cap[kind] == 256 * 1024, kind
    assert "WATCH_SYNC_LIMIT_BYTES" not in model


def test_the_panel_mirrors_the_per_owner_complication_cap() -> None:
    """The panel refuses a split that would pass the cap, so it holds the number.

    The store is the one that decides it, and it refuses the save that would
    pass it. The panel counts first, because a split writes several records per
    complication and a refusal part way through leaves a device half cut. Two
    copies of a number is the price of that, and this is what keeps them equal.
    """
    assert _ts_constant(
        "frontend/src/splitShapes.ts", "COMPLICATION_MAX_PER_OWNER"
    ) == _py_constant("const.py", "COMPLICATION_MAX_PER_OWNER")


def test_uninstall_keeps_every_store_and_says_how_to_wipe_them() -> None:
    """`async_remove_entry` deletes no file: people remove and re-add the
    integration to fix things, and a re-added entry must find its pairings,
    pages and complications. It logs what was kept and how to wipe it.

    Nothing can check this against a live box, because the test would have to
    uninstall the integration, so it is asserted here, statically.
    """
    source = (_PKG / "__init__.py").read_text()
    tree = ast.parse(source, filename="__init__.py")
    removers = [
        node
        for node in ast.walk(tree)
        if isinstance(node, ast.AsyncFunctionDef) and node.name == "async_remove_entry"
    ]
    assert len(removers) == 1, "async_remove_entry is missing or defined twice"
    body = ast.get_source_segment(source, removers[0]) or ""
    assert "async_remove()" not in body, "async_remove_entry deletes a store again"
    assert "_LOGGER.info(" in body
    assert ".storage/wrist_assistant*" in body


def test_unload_stops_the_http_action_library_saving() -> None:
    """A debounced save left on the unloaded store would write the library
    after a re-added entry had already read it."""
    body = _function_source("__init__.py", "async_unload_entry")
    assert "await _async_shutdown_stores(data)" in body
    assert '"http_actions_store",' in (_PKG / "__init__.py").read_text()


def test_unload_stops_the_page_photo_index_saving() -> None:
    """The same for the page photo index: a debounced save would land after
    a re-added entry had already read it."""
    body = _function_source("__init__.py", "async_unload_entry")
    assert "await _async_shutdown_stores(data)" in body
    assert '"page_images_store",' in (_PKG / "__init__.py").read_text()


def test_removing_a_device_in_ha_also_forgets_its_watch_config() -> None:
    """The UI removal is the second forget path, beside the panel's Forget
    (which test_complication_ws.py runs). Its function needs a real device
    registry entry, so it is checked statically here."""
    body = _function_source("__init__.py", "async_remove_config_entry_device")
    assert "watch_config_store.forget_owner(watch_id)" in body


def test_both_device_removal_paths_drop_the_device_s_http_action_marks() -> None:
    """The home's HTTP action library stays when a device goes, but its
    hand-over and delivery marks must not: a phone paired again under the
    same id would never hand over, and Home would count a gone watch."""
    body = _function_source("__init__.py", "async_remove_config_entry_device")
    assert "http_actions_store.forget(watch_id)" in body
    forget = _function_source("complication_ws.py", "ws_forget_device")
    assert "http_actions_store.forget(watch_id)" in forget


def test_both_device_removal_paths_drop_the_device_s_unbound_alerts() -> None:
    """Tell me when (tell_me_when.py): a forgotten device's alerts that
    belong to no user go with it, on HA's device page and the panel's
    Forget alike."""
    body = _function_source("__init__.py", "async_remove_config_entry_device")
    assert "tell_me_when.async_drop_owner(watch_id)" in body
    forget = _function_source("complication_ws.py", "ws_forget_device")
    assert "tell_me_when.async_drop_owner(watch_id)" in forget


def test_tell_me_when_is_wired_like_the_other_stores() -> None:
    """Its debounced saves are written on unload, its capability is
    advertised, and its table is read in the executor, never on the loop."""
    source = (_PKG / "__init__.py").read_text()
    stores = source.split("_DEBOUNCED_STORES = (", 1)[1].split(")", 1)[0]
    assert '"tell_me_when",' in stores
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(TELL_ME_WHEN_CAPABILITY)" in setup
    assert "async_add_executor_job(\n            load_tell_me_table" in setup
    assert "runtime_data.tell_me_when = tell_me_when" in setup


def test_the_alerts_marks_are_dropped_wherever_the_others_are() -> None:
    """``_alerts_sent`` is dropped on a new pairing, a removed device and an
    idle session, as ``_timers_sent`` is."""
    for name in ("note_paired", "drop_session", "_prune_sessions"):
        body = _function_source("api.py", name)
        assert "self._timers_sent.pop(watch_id, None)" in body, name
        assert "self._alerts_sent.pop(watch_id, None)" in body, name


def test_activity_is_wired() -> None:
    """Activity (activity.py): every signed op's context is noted as its
    device's, the Timer's calls as the Timer's, the marks are made from state
    changes, the capability is advertised and the op is routed."""
    new_context = (_PKG / "wa_v2_views.py").read_text().split("def new_context(self)", 1)[1].split("def signed_json", 1)[0]
    assert "contexts.note_context(context.id, self.watch_id)" in new_context
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "timed_actions_hooks.note_context = " in setup
    assert "activity_contexts.note_change(event.context.id" in setup
    assert "register_capability(ACTIVITY_CAPABILITY)" in setup
    assert "runtime_data.activity_contexts = activity_contexts" in setup
    assert '"activity_get": _op_activity_get,' in (_PKG / "wa_v2_views.py").read_text()


def test_device_tab_is_wired() -> None:
    """Device (device_parts.py): the capability is advertised and the op is
    routed."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(DEVICE_TAB_CAPABILITY)" in setup
    assert '"device_get": _op_device_get,' in (_PKG / "wa_v2_views.py").read_text()


def test_room_tab_is_wired() -> None:
    """Room (room.py): the capability is advertised and both ops are
    routed."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(ROOM_TAB_CAPABILITY)" in setup
    views = (_PKG / "wa_v2_views.py").read_text()
    assert '"room_get": _op_room_get,' in views
    assert '"room_set": _op_room_set,' in views

def test_which_room_and_bring_it_here_are_wired() -> None:
    """room_clues.py and music_bring.py: advertised and routed."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(ROOM_FINDER_CAPABILITY)" in setup
    assert "entry.async_on_unload(async_follow_room_clues(hass))" in setup
    assert "register_capability(MUSIC_BRING_CAPABILITY)" in setup
    views = (_PKG / "wa_v2_views.py").read_text()
    for op in ("room_clues", "music_here", "music_bring"):
        assert f'"{op}": _op_{op},' in views


def test_find_is_wired() -> None:
    """entity_index.py: followed, advertised and routed."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "entry.async_on_unload(async_follow_entity_index(hass))" in setup
    assert "register_capability(ENTITY_INDEX_CAPABILITY)" in setup
    assert '"entity_index": _op_entity_index,' in (_PKG / "wa_v2_views.py").read_text()


def test_house_sweep_is_wired() -> None:
    """Leaving and Hush (house.py): the capability is advertised and every
    op is routed."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(HOUSE_SWEEP_CAPABILITY)" in setup
    views = (_PKG / "wa_v2_views.py").read_text()
    for op in ("get", "leave", "undo", "hush", "rules_set"):
        assert f'"house_{op}": _op_house_{op},' in views


def test_live_watts_is_wired() -> None:
    """Live watts (live_watts.py): the capability is advertised, the links
    follow the registries from setup, the op is routed, every reply with a
    body may carry `watts`, every state change is looked at, and the marks
    are dropped wherever the timers' are."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(LIVE_WATTS_CAPABILITY)" in setup
    assert "coordinator.attach_live_watts(live_watts)" in setup
    assert "entry.async_on_unload(live_watts.async_start())" in setup
    assert '"power_get": _op_power_get,' in (_PKG / "wa_v2_views.py").read_text()
    assert 'body["watts"] = watts' in _function_source("api.py", "_stamp_reply")
    assert "self._live_watts.note_state(" in _function_source("api.py", "_handle_state_changed")
    assert "self._live_watts.wake_due(watch_id)" in _function_source("api.py", "_config_behind")
    for name in ("note_paired", "drop_session", "_prune_sessions"):
        assert "self._live_watts.forget(watch_id)" in _function_source("api.py", name), name


def test_house_lockup_is_wired() -> None:
    """Lock Up (house.py): the capability is advertised and its op is routed."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(HOUSE_LOCKUP_CAPABILITY)" in setup
    views = (_PKG / "wa_v2_views.py").read_text()
    assert '"house_lock_up": _op_house_lock_up,' in views


def test_put_back_is_wired() -> None:
    """Put it back (put_back.py): the capability is advertised, every op is
    routed, each op's context is noted, and both bus listeners are there."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(PUT_BACK_CAPABILITY)" in setup
    assert "async_listen(EVENT_CALL_SERVICE, _note_before_call)" in setup
    assert "async_listen(EVENT_STATE_CHANGED, _note_after_call)" in setup
    views = (_PKG / "wa_v2_views.py").read_text()
    for op in ("put_back_get", "put_back_do", "room_remember", "room_remembered", "room_put_back", "room_forget"):
        assert f'"{op}": _op_{op},' in views, op
    assert "put_back.note_context(context.id, self.user_id, self.watch_id)" in views
    assert "put_back.drop_user(user_id)" in setup
    assert "put_back.drop_device(watch_id)" in _function_source("__init__.py", "async_remove_config_entry_device")


def test_home_check_is_wired() -> None:
    """Home Check (home_check.py): the capability is advertised, its six ops
    are routed, and an update's percent rides the slim attributes."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(HOME_CHECK_CAPABILITY)" in setup
    views = (_PKG / "wa_v2_views.py").read_text()
    for op in ("get", "hide", "install", "skip", "backup", "restart"):
        assert f'"home_check_{op}": _op_home_check_{op},' in views, op
    assert '"update_percentage"' in (_PKG / "api.py").read_text()


def test_doorbell_is_wired() -> None:
    """Doorbell (doorbell.py): the capability is advertised, the listener
    starts once Home Assistant has started, and the ops are routed."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(DOORBELL_CAPABILITY)" in setup
    assert "doorbells.async_start()" in setup
    assert "runtime_data.doorbells = doorbells" in setup
    views = (_PKG / "wa_v2_views.py").read_text()
    for op in ("list", "get", "set", "test", "say"):
        assert f'"doorbell_{op}": _op_doorbell_{op},' in views
    assert "register_capability(CAMERA_TALK_CAPABILITY)" in setup
    assert '"camera_talk_list": _op_camera_talk_list,' in views
    assert '"camera_say": _op_camera_say,' in views


def test_wall_mode_is_wired() -> None:
    """Wall mode (wall.py): the capability is advertised and its op is routed."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(WALL_MODE_CAPABILITY)" in setup
    assert '"wall_get": _op_wall_get,' in (_PKG / "wa_v2_views.py").read_text()


def test_a_locked_ipads_doors_are_wired() -> None:
    """Lock this iPad (pad_doors.py): the capability is advertised and its op is routed."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(PAD_DOORS_CAPABILITY)" in setup
    assert '"pad_doors_get": _op_pad_doors_get,' in (_PKG / "wa_v2_views.py").read_text()


def test_calendar_edit_is_wired() -> None:
    """Calendars by days (calendar_edit.py): the capability is advertised, the
    one memory of what was asked is kept and the five ops are routed."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(CALENDAR_EDIT_CAPABILITY)" in setup
    assert "runtime_data.calendar_edit = CalendarEdit(hass)" in setup
    views = (_PKG / "wa_v2_views.py").read_text()
    for op in ("calendar_list", "events_get", "event_add", "event_change", "event_remove"):
        assert f'"{op}": _op_{op},' in views


def test_pad_show_is_wired() -> None:
    """The home shows things on an iPad (pad_show.py): the capability is
    advertised, the poll carries it, the actions are there and go on unload."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(PAD_SHOW_CAPABILITY)" in setup
    assert "coordinator.attach_pad_show(pad_show)" in setup
    assert "runtime_data.pad_show = pad_show" in setup
    assert "entry.async_on_unload(async_register_pad_services(hass, pad_show))" in setup
    views = (_PKG / "wa_v2_views.py").read_text()
    for op in ("pad_shown", "pad_report"):
        assert f'"{op}": _op_{op},' in views


def test_camera_controls_are_wired() -> None:
    """Camera full screen buttons (camera_controls.py): the capability is
    advertised, the three ops are routed, the clip view is registered and the
    module's keepings are dropped on unload."""
    setup = _function_source("__init__.py", "async_setup_entry")
    assert "register_capability(CAMERA_CONTROLS_CAPABILITY)" in setup
    assert "runtime_data.camera_controls = camera_controls" in setup
    assert "entry.async_on_unload(camera_controls.async_shutdown)" in setup
    assert "hass.http.register_view(WACameraClipView(hass))" in setup
    views = (_PKG / "wa_v2_views.py").read_text()
    for op in ("parts", "act", "clip"):
        assert f'"camera_{op}": _op_camera_{op},' in views
