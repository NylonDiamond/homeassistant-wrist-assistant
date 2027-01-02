"""The signed ops of the iPhone's page editor (capability ``page_edit``).

An iPhone edits its own pages and the pages of its user's watches, key by
key, in the library itself (app repo ``docs/page_editor_plan_2026-12.md``,
section 4). Every body may name ``owner_watch_id``, one of the watches
``phone_pages_offer`` lists, or with capability ``ipad_pages`` ``owner_id``, any
device ``my_devices_get`` lists; without them the pages are the asking phone's
own. Every ``page`` on the wire is the library's raw page, with ``styles`` and
``own``.

============== ================================ ==============================
op             body                             reply, beside ``ok``
============== ================================ ==============================
my_devices_get                                  devices: [{id, name,
                                                device_kind, form, platform,
                                                is_me, ipad_pages}]
pages_list                                      pages: [{page_id, device_kind,
                                                name, icon, hidden, revision,
                                                tiles, editable,
                                                shared_with,
                                                slides_off, touch_off}],
                                                device_kind, form,
                                                screen_size, app_version,
                                                draws_live, draws_looks,
                                                draws_subjects,
                                                draws_slides
page_get       page_id, since_revision?         page, revision, device_kind,
                                                owners, editable; or
                                                unchanged, revision
page_edit      page_id, edit_id, base_revision, revision, page, clashes, gone,
               page?, styles?, tiles?, add?,    kept, pages_revision
               remove? (:mod:`page_edit`)
page_create    page_id, name, page? | ready?,   page_id, revision, already,
               device_kind?                     pages_revision
page_copy      page_id | page_ids, new_page_id, page_id, revision, already,
               name?, to_owner_watch_id? |      left_out, pages_revision
               to_owner_id? | to_self?,
               device_kind?
page_remove    page_id, if_revision?            pages_revision
pages_arrange  order?, hide?, show?             pages_revision
page_versions  page_id                          versions: [{id, until, by}]
page_version   page_id, id                      page
page_version_restore page_id, id                revision, page, undo,
                                                pages_revision
page_tiles_make entity_ids, page_id?, theme?,   tiles, with a size, no place
               gradient?, live?, faces?
looks_list                                      looks: [{id, name, arrange}]
looks_save     name?, arrange                   looks
looks_delete   id                               looks
============== ================================ ==============================

``revision`` is the page's own, ``pages_revision`` that of this iPhone's pages
record, 0 for none. Asked again with the id the iPhone made (an edit, a new
page, a copy), nothing is done twice.

``ready`` is a page Home Assistant lays out (:mod:`ready_page`, capability
``page_create_ready``): ``{"kind": "room", "area_id"}`` or ``{"kind": "music",
"entity_ids"}``, or with capability ``live_pages`` the ``kind`` of a page of
live tiles (``live_pages.PAGE_IDS``), with what the person picked. Whether the
device draws live tiles is read from its app version, and for the iPhone
itself from ``live`` in ``ready`` when it says so; for the ten newer pages
(``live_pages.NEWER_PAGE_IDS``) and the nineteen of the later looks
(``LOOKS_PAGE_IDS``), and those with tiles for new subjects
(``SUBJECTS_PAGE_IDS``), only the version counts. ``unknown_room``, ``empty``
and ``app_too_old`` 409 are its refusals. ``draws_live`` in ``pages_list``
says the same of the device whose pages they are, and ``draws_looks`` whether
its app draws the later looks and the whole styles too: a tile made for one that
does not starts as an older look, or as a button. ``draws_subjects`` says it
of the tiles for new subjects. ``draws_slides`` says whether it reads a tile's
own hold and slide, and ``slides_off`` of a page which other devices that have it
do not. ``touch_off`` of a page is every device that has it, the one asked about
too, that does not read what a tap and a hold do (``tapDoes``, ``holdDoes``) and
a slide that sets another device.

``my_devices_get`` lists the devices of the person who asks: this phone or iPad
(``is_me``), their others, and their watches (``pad_pages.persons_devices``).
``form`` is ``ipad`` for an iPad, which is an ``iphone`` too, and ``ipad_pages``
says that it may have pages of 36 columns.

``device_kind`` ``ipad`` makes a new page or a copy one of those (``wrong_kind``
for a device that is no iPad). A page's own is ``watch``, ``iphone`` or ``ipad``.
``page_ids`` in a copy, two or three pages of one device, makes one iPad page of
them beside each other, in that order, each with its name over it.

With ``"preview": true`` (capability ``ipad_pages``) ``page_copy`` and
``page_create`` with ``ready`` answer the page they would make, ``{"page",
"left_out"?}``, and keep nothing. No id for it is asked for.

``versions`` are how a page was before each editing session
(``page_versions.py``, capability ``page_versions``), the newest first:
``until`` in seconds is when it was changed, ``by`` the name of the device that did
that, null for Home Assistant's own editor. ``undo`` is the version that takes a
restore back, null when it changed nothing.

A refusal is ``{"ok": false, "error", "reason", "message"}`` with nothing
written: ``not_an_iphone`` and ``not_yours`` 403, ``not_found`` 404,
``shared_with_others`` 409 with ``owners`` (the names of the devices that are
not this person's: a change would reach them too), ``wrong_kind``,
``no_pages_record`` and
``awaiting_move`` 409, ``changed`` 409 (the page is not at ``if_revision`` any
more), ``invalid`` 400 and ``unavailable`` 503.

The handlers take the view's op context and nothing else of the views, so
they live, and are tested, on their own.
"""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Any

from homeassistant.helpers import device_registry as dr

from .device_lookup import page_changed_by, paired_device_name
from .device_platform import entry_form
from .library import new_item_id
from .looks_store import LooksStoreError
from .new_tile import DEFAULT_THEME, NewTileError, make_tiles
from .notifications import is_iphone_entry, phone_watch_ids
from .pad_pages import persons_devices
from .panel_access import device_may_take_item, owners_of_others
from .ready_page import (
    ReadyPageError,
    async_hourly,
    build_ready_page,
    device_draws_live,
    device_draws_looks,
    device_draws_slides,
    device_reads_touch,
    device_draws_subjects,
)
from .watch_config_store import WatchConfigStoreError

_STATUS = {
    "not_an_iphone": 403,
    "not_yours": 403,
    "not_found": 404,
    "shared_with_others": 409,
    "wrong_kind": 409,
    "no_pages_record": 409,
    "awaiting_move": 409,
    "changed": 409,
    "unknown_room": 409,
    "empty": 409,
    "app_too_old": 409,
    "invalid": 400,
    "unavailable": 503,
}


class _Refused(Exception):
    def __init__(self, code: str, reason: str, **more: Any) -> None:
        super().__init__(reason)
        self.code, self.reason, self.more = code, reason, more


class _Call:
    """One signed ask of an iPhone: whose pages it is about, and what the
    person whose iPhone it is may change."""

    def __init__(self, ctx: Any, admin: bool, asked: Any = None) -> None:
        self.ctx = ctx
        # What ``_op``'s ``first`` answered.
        self.asked = asked
        self.phone: str = ctx.watch_id
        self.store = getattr(ctx.domain_data, "watch_config_store", None)
        self.secrets = ctx.domain_data.widget_secret_store
        self.admin = admin
        entries = self.secrets.all_entries
        self.watches = phone_watch_ids(entries, self.phone)
        self.mine = persons_devices(entries, self.phone, self.watches)
        self.owner = self.device("owner") or self.phone

    @property
    def preview(self) -> bool:
        """Only to look at the page: nothing is kept."""
        return self.field("preview") is True

    def field(self, name: str) -> Any:
        return self.ctx.payload.get(name)

    def device(self, name: str) -> str | None:
        """The device ``<name>_watch_id`` names, one of this phone's watches,
        or ``<name>_id``, any device of its person. None for neither."""
        watch_id, any_id = self.field(f"{name}_watch_id"), self.field(f"{name}_id")
        if watch_id is not None and watch_id not in self.watches:
            raise _Refused("not_yours", "That watch is not one of this phone's watches.")
        if any_id is not None and any_id not in self.mine:
            raise _Refused("not_yours", "That device is not one of yours.")
        if watch_id is not None and any_id is not None and watch_id != any_id:
            raise _Refused("invalid", f"name one device in {name}_watch_id or {name}_id")
        return watch_id if any_id is None else any_id

    def ids(self, name: str) -> list[str]:
        """A list of page ids a field holds, empty for no such field."""
        held = self.field(name)
        if held is None:
            return []
        if not isinstance(held, list) or not all(isinstance(page_id, str) for page_id in held):
            raise _Refused("invalid", f"{name} must be a list of page ids")
        return held

    def names(self, owners: list[str]) -> list[str]:
        """What a person calls these devices."""
        registry = dr.async_get(self.ctx.hass)
        return [paired_device_name(registry, self.secrets.get(owner), owner) for owner in owners]

    def others(self, owners: list[str]) -> list[str]:
        """The devices of ``owners`` a change would reach that are not this
        person's (``panel_access.owners_of_others``)."""
        return owners_of_others(
            self.secrets,
            self.phone,
            self.ctx.user_id,
            self.admin,
            [owner for owner in owners if owner not in self.mine],
        )

    def may_change(self, owners: list[str]) -> bool:
        """Whether this person may change an item these devices have. One no
        device has is an administrator's."""
        return self.admin or (bool(owners) and not self.others(owners))

    def may_take(self, owners: list[str]) -> bool:
        return device_may_take_item(self.secrets, self.phone, self.ctx.user_id, self.admin, owners)

    def with_pages_revision(self, reply: dict[str, Any]) -> dict[str, Any]:
        return {**reply, "pages_revision": self.store.pages_revision(self.phone)}


def _op(
    run: Callable[[_Call], dict[str, Any]],
    *,
    looks: bool = False,
    first: Callable[[Any], Awaitable[Any]] | None = None,
) -> Callable[[Any], Awaitable[Any]]:
    """The handler of one op: who asks, then ``run``, then the signed reply.
    ``run`` never waits, so what it reads and writes is one change; what has to
    be waited for is asked ``first``."""

    async def handler(ctx: Any) -> Any:
        try:
            store = getattr(ctx.domain_data, "looks_store" if looks else "watch_config_store", None)
            secrets = getattr(ctx.domain_data, "widget_secret_store", None)
            if store is None or secrets is None:
                raise _Refused("unavailable", "integration not ready")
            if not is_iphone_entry(secrets.get(ctx.watch_id)):
                raise _Refused("not_an_iphone", "Only a phone edits pages from its app.")
            user = await ctx.hass.auth.async_get_user(ctx.user_id) if ctx.user_id else None
            asked = await first(ctx) if first is not None else None
            reply = run(_Call(ctx, bool(user is not None and user.is_active and user.is_admin), asked))
        except _Refused as err:
            return _refusal(ctx, err.code, err.reason, **err.more)
        except (WatchConfigStoreError, LooksStoreError) as err:
            return _refusal(ctx, err.code, err.message)
        except NewTileError as err:
            return _refusal(ctx, "invalid", str(err))
        except ReadyPageError as err:
            return _refusal(ctx, err.code, err.message)
        return ctx.signed_json({"ok": True, **reply})

    handler.__name__ = f"op{run.__name__}"
    handler.__doc__ = run.__doc__
    return handler


def _refusal(ctx: Any, code: str, reason: str, **more: Any) -> Any:
    return ctx.signed_json(
        {"ok": False, "error": code, "reason": reason, "message": reason, **more},
        status=_STATUS.get(code, 400),
    )


def _my_devices_get(call: _Call) -> dict[str, Any]:
    """The devices of the person who asks, this one first."""
    entries = [(device_id, call.secrets.get(device_id)) for device_id in call.mine]
    return {
        "devices": [
            {
                "id": device_id,
                "name": name,
                "device_kind": "iphone" if is_iphone_entry(entry) else "watch",
                "form": entry_form(entry),
                # What an app calls it: an Android phone is no iPhone.
                "platform": getattr(entry, "platform", None),
                "is_me": device_id == call.phone,
                "ipad_pages": entry_form(entry) == "ipad",
            }
            for (device_id, entry), name in zip(entries, call.names(call.mine), strict=True)
        ]
    }


def _draws_slides(entry: Any) -> bool:
    return device_draws_slides(entry, "iphone" if is_iphone_entry(entry) else "watch")


def _reads_touch(entry: Any) -> bool:
    return device_reads_touch(entry, "iphone" if is_iphone_entry(entry) else "watch")


def _pages_list(call: _Call) -> dict[str, Any]:
    """One device's pages, in its order."""
    entry = call.secrets.get(call.owner)
    kind = "iphone" if is_iphone_entry(entry) else "watch"
    pages = []
    for held in call.store.device_pages(call.owner):
        owners = held["owners"]
        others = [owner for owner in owners if owner != call.owner]
        pages.append(
            {
                **{
                    key: held[key]
                    for key in ("page_id", "device_kind", "name", "icon", "hidden", "revision", "tiles")
                },
                **({"one_picture": True} if held["one_picture"] else {}),
                "editable": not call.others(owners),
                "shared_with": call.names(others),
                "slides_off": call.names([owner for owner in others if not _draws_slides(call.secrets.get(owner))]),
                "touch_off": call.names([owner for owner in owners if not _reads_touch(call.secrets.get(owner))]),
            }
        )
    return {
        "pages": pages,
        "device_kind": kind,
        "form": entry_form(entry),
        "screen_size": getattr(entry, "screen_size", None),
        "app_version": getattr(entry, "app_version", None),
        "draws_live": device_draws_live(entry, kind),
        "draws_looks": device_draws_looks(entry, kind),
        "draws_subjects": device_draws_subjects(entry, kind),
        "draws_slides": _draws_slides(entry),
    }


def _page_get(call: _Call) -> dict[str, Any]:
    """One page, or that the one the editor holds is still the newest."""
    held = call.store.device_page(call.owner, call.field("page_id"))
    since = call.field("since_revision")
    if isinstance(since, int) and not isinstance(since, bool) and since == held["revision"]:
        return {"unchanged": True, "revision": since}
    return {
        "page": held["page"],
        "revision": held["revision"],
        "device_kind": held["device_kind"],
        "owners": call.names(held["owners"]),
        "editable": not call.others(held["owners"]),
    }


def _page_edit(call: _Call) -> dict[str, Any]:
    """An editor's changes, key by key (``WatchConfigStore.library_edit_page``).
    A watch's page is changed in the library: the watch collects it as it
    collects a panel's save, and until then shows as not up to date."""
    held = call.store.device_page(call.owner, call.field("page_id"))
    if others := call.others(held["owners"]):
        raise _Refused(
            "shared_with_others",
            "Somebody else has this page too.",
            owners=call.names(others),
        )
    result = call.store.library_edit_page(
        held["item_id"], call.ctx.payload, writer=call.phone, updated_by=call.phone, knows_ipad=True
    )
    return call.with_pages_revision(result)


def _page_versions(call: _Call) -> dict[str, Any]:
    """How a page was before each editing session, the newest first."""
    held = call.store.device_page(call.owner, call.field("page_id"))
    registry = dr.async_get(call.ctx.hass)
    return {
        "versions": [
            {
                "id": version["id"],
                "until": version["until"],
                "by": page_changed_by(registry, call.secrets.get(version["by"]), version["by"]),
            }
            for version in call.store.library_page_versions(held["item_id"])
        ]
    }


def _page_version(call: _Call) -> dict[str, Any]:
    """One earlier version, for its picture."""
    held = call.store.device_page(call.owner, call.field("page_id"))
    return {"page": call.store.library_page_version(held["item_id"], call.field("id"))}


def _page_version_restore(call: _Call) -> dict[str, Any]:
    """A page as it was in one of its versions, on every device that has it,
    so it is refused where an edit is."""
    held = call.store.device_page(call.owner, call.field("page_id"))
    if others := call.others(held["owners"]):
        raise _Refused(
            "shared_with_others",
            "Somebody else has this page too.",
            owners=call.names(others),
        )
    return call.with_pages_revision(
        call.store.library_restore_page(
            held["item_id"], call.field("id"), writer=call.phone, updated_by=call.phone, knows_ipad=True
        )
    )


async def _page_prices(ctx: Any) -> Any:
    ready = ctx.payload.get("ready")
    return await async_hourly(ctx.hass, ready.get("kind")) if isinstance(ready, dict) else ()


def _page_create(call: _Call) -> dict[str, Any]:
    """A new page, last on the device: empty, with the content of ``page``, or
    one Home Assistant lays out for it (``ready``)."""
    page_id, page = call.field("page_id"), call.field("page")
    page_kind = call.store.page_kind_for(call.owner, call.field("device_kind"))
    if (ready := call.field("ready")) is not None:
        if call.preview:
            page_id = new_item_id()
        if page is not None or not isinstance(ready, dict) or not isinstance(page_id, str):
            raise _Refused("invalid", "ready must be an object, without a page")
        own = call.owner == call.phone
        entry = call.secrets.get(call.owner)
        kind = "iphone" if is_iphone_entry(entry) else "watch"
        page = build_ready_page(
            call.ctx.hass,
            ready.get("kind"),
            page_id,
            new_item_id,
            name=call.field("name"),
            area_id=ready.get("area_id"),
            entity_ids=ready.get("entity_ids"),
            device_kind=page_kind,
            # An iPhone knows itself; of its watch only the app's version says.
            live=device_draws_live(entry, kind, ready.get("live") if own else None),
            newer=device_draws_live(entry, kind),
            looks=device_draws_looks(entry, kind),
            subjects=device_draws_subjects(entry, kind),
            hourly=call.asked,
        )
        if call.preview:
            return {"page": page}
    elif call.preview:
        raise _Refused("invalid", "a preview is of a page Home Assistant lays out")
    return call.with_pages_revision(
        call.store.device_page_create(
            call.owner,
            page_id,
            call.field("name"),
            page,
            device_kind=page_kind,
            updated_by=call.phone,
            may_take=call.may_take,
        )
    )


def _page_copy(call: _Call) -> dict[str, Any]:
    """A copy of a page, on the same device, another of this person's or this
    one. A page somebody else has too can be copied: the copy is this person's
    own."""
    other = call.device("to_owner")
    to_self = call.field("to_self") is True
    if other is not None and to_self:
        raise _Refused("invalid", "name one device for the copy")
    page_id, device_kind = call.field("page_id"), call.field("device_kind")
    joined: list[str] = []
    if call.field("page_ids") is not None:
        ids = call.ids("page_ids")
        if page_id is not None or device_kind not in (None, "ipad") or len(ids) not in (2, 3):
            raise _Refused("invalid", "page_ids makes one iPad page of two or three, without a page_id")
        page_id, joined = ids[0], ids[1:]
    if call.preview:
        return call.store.device_page_copy_preview(
            call.owner,
            page_id,
            call.phone if to_self else other or call.owner,
            call.field("name"),
            device_kind=device_kind,
            join=joined,
        )
    return call.with_pages_revision(
        call.store.device_page_copy(
            call.owner,
            page_id,
            call.phone if to_self else other or call.owner,
            call.field("new_page_id"),
            call.field("name"),
            device_kind=device_kind,
            join=joined,
            updated_by=call.phone,
            may_take=call.may_take,
        )
    )


def _page_remove(call: _Call) -> dict[str, Any]:
    """A page off this device, and its complications that opened it open
    nothing. Other devices keep it. One no device has left is deleted, and what
    opened it goes from this person's own pages and menus only. With
    ``if_revision`` only while the page is still at it: the editor takes away a
    new page nobody did anything with, and somebody may just have."""
    if (wanted := call.field("if_revision")) is not None:
        if not isinstance(wanted, int) or isinstance(wanted, bool):
            raise _Refused("invalid", "if_revision must be a revision")
        if call.store.device_page(call.owner, call.field("page_id"))["revision"] != wanted:
            raise _Refused("changed", "The page was changed.")
    call.store.device_page_remove(
        call.owner,
        call.field("page_id"),
        updated_by=call.phone,
        may_change=call.may_change,
    )
    return call.with_pages_revision({})


def _pages_arrange(call: _Call) -> dict[str, Any]:
    """The device's pages in another order, some hidden or shown."""
    call.store.device_pages_arrange(
        call.owner, call.ids("order"), call.ids("hide"), call.ids("show"), updated_by=call.phone
    )
    return call.with_pages_revision({})


def _page_tiles_make(call: _Call) -> dict[str, Any]:
    """New tiles, dressed as the panel's Add tile dresses them. Nothing is
    stored: the editor places them and adds them with an edit. They take the
    theme of the page ``page_id``. ``theme`` (a name, or ``""`` for none) and
    ``gradient`` (whether it uses gradient colors) say what the editor
    changed there and has not sent yet.

    ``live`` (capability ``live_tiles``) is ``watch``, ``iphone`` or ``ipad``,
    the device the page is for: each tile whose kind has a live tile comes as that, at its
    first size there. An app that does not send it gets the tiles of before.
    ``faces`` are live tiles with no entity, ``{"face", "area_id"?, "with"?, "name"?}`` each
    (:func:`new_tile.make_tiles`)."""
    page_id = call.field("page_id")
    theme, gradient = call.field("theme"), call.field("gradient")
    if theme is not None and not isinstance(theme, str):
        raise _Refused("invalid", "theme must be the name of a theme")
    if gradient is not None and not isinstance(gradient, bool):
        raise _Refused("invalid", "gradient must be true or false")
    page = None if page_id is None else call.store.device_page(call.owner, page_id)["page"]
    entry = call.secrets.get(call.owner)
    kind = "iphone" if is_iphone_entry(entry) else "watch"
    unsent = {
        key: value
        for key, value in (("themeOverride", theme), ("useGradientColors", gradient))
        if value is not None
    }
    if unsent:
        page = {**(page if page is not None else {"themeOverride": DEFAULT_THEME}), **unsent}
    return {
        "tiles": make_tiles(
            call.ctx.hass,
            call.field("entity_ids"),
            new_item_id,
            page,
            # A tile of an iPad's page is an iPhone's.
            "iphone" if call.field("live") == "ipad" else call.field("live"),
            call.field("faces"),
            # Of its watch only the stored version says what it draws.
            device_draws_looks(entry, kind),
            device_draws_subjects(entry, kind),
        )
    }


# The home's own looks for a tile (``looks_store.py``). They are the
# household's, as in the panel, and no page depends on one.


def _looks_list(call: _Call) -> dict[str, Any]:
    """Every look this home kept."""
    return {"looks": call.ctx.domain_data.looks_store.list()}


def _looks_save(call: _Call) -> dict[str, Any]:
    """Keep a tile's arrangement under a name."""
    call.ctx.domain_data.looks_store.save(call.field("name"), call.field("arrange"))
    return _looks_list(call)


def _looks_delete(call: _Call) -> dict[str, Any]:
    """Forget a look. A tile that has it keeps it."""
    look_id = call.field("id")
    if not isinstance(look_id, str):
        raise _Refused("invalid", "id must be the id of a look")
    call.ctx.domain_data.looks_store.delete(look_id)
    return _looks_list(call)


op_my_devices_get = _op(_my_devices_get)
op_pages_list = _op(_pages_list)
op_page_get = _op(_page_get)
op_page_edit = _op(_page_edit)
op_page_versions = _op(_page_versions)
op_page_version = _op(_page_version)
op_page_version_restore = _op(_page_version_restore)
op_page_create = _op(_page_create, first=_page_prices)
op_page_copy = _op(_page_copy)
op_page_remove = _op(_page_remove)
op_pages_arrange = _op(_pages_arrange)
op_page_tiles_make = _op(_page_tiles_make)
op_looks_list = _op(_looks_list, looks=True)
op_looks_save = _op(_looks_save, looks=True)
op_looks_delete = _op(_looks_delete, looks=True)
