# Edits: what an editor changed, put on the page as it is by then

An editor sends what changed, key by key, with the value it started from. Home Assistant puts
that on the stored page (`custom_components/wrist_assistant/page_edit.py`), and the iPhone app
does the same with what it has not sent yet. Every language reads these cases, and one list of
the keys that belong together, `src/watch-pages/page-list-units.json`.

## The rules

1. Two values are the same when they are the same JSON: `null` and no key are one, `1` and `1.0`
   are one. A slide map (`slides.maps`) is a set of (direction, value) pairs in any order.
2. `set` puts each key on the page or the tile, `null` takes it out. For a key that must be there
   (`required` in `page-keys.json`) `null` writes its default.
3. A key that holds neither its `was` nor the new value is a **clash**: somebody else changed it.
   The new value wins, and the reply has one row with the values it replaced:
   `{"tile": id, "keys": [...], "theirs": {key: value}}`. `tile` is `null` for the page itself.
   In `theirs`, `null` is no key.
4. A place (`gridCol`, `gridRow`, `colSpan`, `rowSpan`), each list with the keys that go with it,
   and the five slide maps are one unit each: compared as one, set as one, one row for a
   clash. The `with` keys go along when the unit is there and do not call for it by themselves.
   An editor sends a unit whole. Of one sent in part only the keys in `set` count: what only
   `was` names is never written.
5. In `styles`, `null` is a value ("the default here") and no key is another thing. `clear` takes
   a key out. A clash row has `"styles"` too: `"page"` for the whole page's layer or
   `"kinds.<group>"` for a group's (`"kinds.page"` are the Go to page tiles), and `theirs` is empty
   when the layer did not have the key. A layer with nothing in it goes, and so does `styles`.
6. `own` adds keys to the tile's list and `follow` takes them out; nothing else about the tile
   changes. The list is written in order, and not at all when it is empty.
7. A change of a tile that is not there is skipped, and its id is in `gone`. A tile to add whose id is
   there already landed before (its answer was lost), and somebody may have changed it since. It is
   a change of that tile with no `was`: each key it has is set, one there with another value is a
   clash, `own` is added to, and a key it does not have stays as it is. It does have all of a unit
   it has a key of, a missing one as no key. A tile to remove that is not there is no news. One that
   somebody changed since stays, and its id is in `kept`.
8. After that, the tiles the edit placed (a unit of the place that is not already as sent, and every
   tile that is new) stay. The others go down, in the order of their row, then column, then the list, until
   they lie on no placed or moved tile. Once moved, a tile also goes past the ones that stayed. Tiles
   that lay on each other before, with neither moved, are left alone. The list keeps its order.

Ids are compared in any case. The order of the clashes is the page, its looks (the page's, then
the groups by name), then the tiles as sent.

## A case

`{ "name", "page", "edit", "expected": { "page", "clashes", "gone", "kept" } }`. `page` is the page as it is
now. `base`, where a case has it, is the page the editor last saw: a tile that differs between the two
was changed since. Compare as JSON, whatever the order of the keys, but not of the tiles.
