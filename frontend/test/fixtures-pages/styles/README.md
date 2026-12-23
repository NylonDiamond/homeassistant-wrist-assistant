# Styles: this tile, all of its kind, the whole page

How a page's `styles` reach its tiles. Home Assistant resolves them for the devices
(`custom_components/wrist_assistant/page_styles.py`), the panel for its pictures and the
iPhone editor for its canvas. All three read these cases and one table,
`src/watch-pages/page-styles.json`. The panel's copies lead: Home Assistant keeps a copy of
the table (`page_styles.json`) and the app copies this folder and the table, byte for byte.

```json
page: "styles": { "page": { "color": "#5b8def" }, "kinds": { "light": { "arrange": null } } }
tile: "own": ["color", "arrange"]
```

Both keys live in the library only. A device's page never has them.

## The rules

1. A tile with no parts follows no layer: `noParts.kinds`, and a tile of `noParts.picture.kinds`
   whose `key` holds `value` (a camera that shows its picture).
2. A tile's group is the one in `groups` that lists its kind (the entity id up to the first
   dot), else the kind itself. A tile of the `speaker.of` group whose **own, stored** `speaker.key` is
   `speaker.value` is in `speaker.group`. A layer's value never moves a tile to another group.
3. For each key of `keys`: the tile's stored value when `own` names the key, else the
   group's, else the page's, else the tile's stored value. A layer has a value for a key when it
   holds the key, `null` too.
4. `null` in a layer is the key's default: a `required` key is written with its `default`, any other
   key is taken out.
5. A `kindOnly` key is read from a kind group, never from `page`.
6. Each value is taken whole. `arrange` and `iconGlow` are not mixed between layers.
7. A key that is not in `keys` is passed over in a layer. A save that holds one is refused.
8. `styles` and `own` come off. Nothing else changes, so a page without them stays as it is.

## Writing

- The keys of a bundle move together. An editor that sets one writes all of them on that level, as
  the tile shows them (`null` for one it has not), and names all of them in `own`. The rules above still read key by
  key, so a part of a bundle works (`part-of-a-bundle-leaves-the-rest.json`).
- Setting a key on a wider level takes it out of the narrower ones. The editor offers to keep it for the
  tiles that had their own.
- `default` on a key that is not `required` is what the apps read when the key is missing.
  The rules do not need it. Home Assistant uses it to see that a device sent the same value.

## A case

`{ "name", "page", "resolved" }`: the page as the library holds it, and as a device gets it.
Compare as JSON, whatever the order of the keys.
