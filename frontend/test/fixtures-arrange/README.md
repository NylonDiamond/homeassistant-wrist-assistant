# Arrangement fixtures

Shared between the Home Assistant panel and the iPhone and watch apps. The
panel's copy (`frontend/test/fixtures-arrange/` in the integration repo) is
written by its tests; the apps copy the folder byte for byte. Each file is
one tile with its `arrange` key and where each part lands.

The key has two halves. `parts` is what an app from before `flow` draws, and
what the first half of this page and the files without `flow-` in their name
are about. `flow` is the layout with stacks: see "The flow" below. A key with
a `flow` is drawn by it, and `parts` then only places the bar and the button.

## The key

A tile key, absent means Default (every part in its native place):

```json
"arrange": {"v": 1, "parts": {
  "icon":  {"spot": "tr", "dx": 0, "dy": 0, "scale": 1.2, "hidden": false},
  "name":  {"spot": "bl"},
  "state": {"hidden": true},
  "bar":   {"spot": "bc"},
  "button": {"spot": "bl"}}}
```

- Parts: `icon` (the glyph; the icon glow and a person's photo travel with
  it), `name`, `state`, `bar` (the brightness or level bar across the top) and
  `button` (the round play or pause, or fan, button; its touch area goes with
  it). Each is optional; a part that is not listed sits in its native place.
  A build that does not know `bar` or `button` ignores them.
- `spot`: one of `tl tc tr ml mc mr bl bc br` (row top, middle, bottom, then
  column left, centre, right), or absent for the native place.
- `dx`, `dy`: a move as a share of the tile's width and height, -0.5 to 0.5.
- `scale`: 0.8 to 1.5, default 1. For text it scales the font, for the icon
  its glyph box.
- `hidden`: true hides the part.
- Read tolerantly: an unknown spot is dropped, numbers are clamped to their
  range, a version other than 1 reads as Default. Written sparsely: defaults
  left out, a part with no change dropped, the whole key dropped when no
  part has a change.

## The math

Inputs: the drawn tile T (its width and height), the content box C (the tile
less the native inset the centred layout already uses: `insetH` at the left
and right, `insetV` at the top and bottom), a part's native rect R (where
the centred layout put it: the glyph's box, the name's text block, the
state's box, the bar's track, the button's circle), and the part's entry.

1. Scaled size: S = (R.width * scale, R.height * scale). The name is the one
   exception: its box keeps its native width, only its height (its font)
   scales, so S = (R.width, R.height * scale).
2. With a spot, anchor the scaled rect to C. Column l puts its left edge at
   C's left, c centres it on C's middle across, r puts its right edge at C's
   right. Row t puts its top at C's top, m centres it on C's middle down, b
   puts its bottom at C's bottom. Without a spot, keep the scaled rect
   centred on R's centre.
3. Then move it by (dx * T.width, dy * T.height).
4. Hold text a little past T's edge: at most one grid cell, where the grid is
   T cut in 12 columns and 8 rows, and at most half of itself, so it never
   leaves the tile. over X = min(T.width / 12, S.width / 2), over Y =
   min(T.height / 8, S.height / 2). For the name and the state, y = max(-over Y, min(y, T.height - S.height + over Y)).
   For the state also x = max(-over X, min(x, T.width - S.width + over X)). The
   name is free across, as its box is nearly T's width whatever the name's
   length. The icon, the bar and the button are not held: they may hang over,
   and the tile's shape cuts what does. See `text-stays-inside.json` and
   `bar-moved.json`.
5. Hidden: the part is not drawn. Nothing else moves.
6. The name's text alignment: with a spot, its column sets it (l leading,
   c centre, r trailing); without one it keeps its native alignment, which
   in the centred layout is centre.

The icon's glow is centred on the icon's rect and scales with it; a
person's photo fills the icon's rect. A LIVE chip is not a part and never
moves.

Free is offered only for tiles drawn in the centred layout. A tile whose
picture fills it (a camera showing its picture, album art), a chart, and a
stacked or strip tile ignore the key and draw every part as Default.

One case changes the layout itself. A tile under 4 rows whose key hides the
name and the state, and not the icon, is laid out with no name and no state.
That draws only an icon, in the centred layout, and the key then places the
icon. See `short-icon-only.json`.

## A file

| Key | What it is |
| --- | --- |
| `name`, `about` | The file's name and what it covers. |
| `device` | `watch` or `iphone` (the iPhone look). |
| `tile`, `states` | The tile as stored, without its `arrange`, and the Home Assistant states the panel drew it with. |
| `cell`, `unit` | The tile's grid cell and the grid unit, in points, on the panel's reference screen. |
| `size` | T: the drawn tile, its cell less the cell inset. |
| `applies` | Whether the tile is drawn in the centred layout, so its key is used. |
| `content` | C (only when `applies`). |
| `native` | R for each part the tile draws (only when `applies`). |
| `arrange` | The key. |
| `expected` | For each part in `native`: its `rect`, the `scale` it is drawn at, `hidden`, and for the name its `align` (only when `applies`). |

The rects in `native` come from the panel's layout. Names, states and
numbers are in the tile font, Inter, on both devices, and the panel measures
them from Inter's own advances and kerning, as the apps' CoreText does, so an
app's layout lands on the same rects. A chosen rounded, monospaced or serif
design is still the panel's estimate there. So an app checks the math from the file's own `size`, `content`
and `native` against `expected`, never its own layout's rects. Numbers are
rounded to 4 decimals; compare within 0.001.

## The files

| File | Covers |
| --- | --- |
| `spots-top-row.json` | The top row of spots (icon `tl`, name `tc`, state `tr`) on a lit light, watch. |
| `spots-middle-row.json` | The middle row (icon `mr`, name `ml` leading, state `mc`) on a switch, watch. |
| `spots-bottom-row-iphone.json` | The bottom row (icon `bc`, name `br` trailing, state `bl`) on a sensor, iPhone. |
| `drag-offset.json` | A drag: the icon moved from its native place, the name moved from a spot; the state not listed. |
| `short-icon-only.json` | A short light whose key hides its name and state: laid out as only an icon, centred. |
| `text-stays-inside.json` | Moved past the edges: the name is held a little past the bottom, the state a little past the top and left, the icon hangs over. |
| `bar-moved.json` | A lit light's bar at the bottom at 80%, hanging over the edge. |
| `scale-up-down-iphone.json` | Sizes: icon 150% about its centre, name 120% (native width kept), state 80% in a spot, iPhone. |
| `hidden-parts.json` | Name and state hidden, icon 120% in the middle; hidden parts keep their rects. |
| `person-photo.json` | A person's photo as the icon part, in a spot at 80% with a nudge. |
| `ignored-camera-picture.json` | A camera showing its picture: the key is ignored. |
| `ignored-strip.json` | A tile under 4 rows (a strip): the key is ignored. |

To rewrite the computed fields after changing a file's inputs or the
panel's layout: `WA_WRITE_ARRANGE_FIXTURES=1 npx vitest run
test/arrange-fixtures.test.ts` in the panel's `frontend`, then read the diff.

## Which tiles draw the key

The centred layout places the parts. On the watch a tile only has that layout
when it fits, so a smaller tile ignores the key (`ignored-strip.json`), unless
the key hides its name and state (`short-icon-only.json`). On the iPhone a tile
with the key always takes the centred layout, whatever its size, and keeps it
when its parts do not fit: the person placed them and sees them. Its glyph then
stands at the centred layout's tiny floor (`small-tile-iphone.json`).

## The flow

```json
"arrange": {"v": 1,
  "parts": {"state": {"spot": "ml", "dy": 0.12}, "name": {"spot": "bl"}},
  "flow": {
    "parts": {"state": {"spot": "bl", "scale": 1.9, "bold": true},
              "name": {"spot": "bl"},
              "note": {"hidden": true}},
    "order": ["state", "name", "note"]}}
```

- Parts: `icon`, `name`, `state` and `note`. The note is what a value says
  after its number: a thermostat's "to 72°", "Now 71°" under two buttons.
- `spot`, `dx`, `dy` read as in `parts`. `scale` is 0.6 to 2.4, default 1.
- `hidden`: true leaves the part out. False is kept as written: that part is
  never left out to make room. Absent, the note and the icon may be.
- `bold`: true draws a text bold, false regular, absent as the tile has it.
- `order`: the order parts at one spot stack in. Unknown and repeated names
  are dropped.
- A `flow` with no part in it counts: the tile is drawn by the flow with every
  part where the tile puts it.
- Keys an app does not know are kept when it writes the key again, in the key,
  in `flow`, in both `parts` and in each entry.
- `parts` is always written beside `flow`, for apps that do not know it, and
  never with the name and the value on one spot ("What an older app draws").
- With a `flow`, the key is drawn on every tile with parts: a short one, and
  one with a slider, two buttons or a player on it. A camera's picture, album
  art on a plain tile, and a chart still ignore it.

### What goes in

A file's `input`. All lengths are points of the tile as it is laid out: on the
iPhone the virtual watch tile's (`zoom` is what it is then drawn bigger by).

| Key | What it is |
| --- | --- |
| `tile` | T, the drawn tile. |
| `content` | C, where the parts may stand. |
| `frame` | The box a part placed freely starts from: T less the same padding on all sides, so its middle is T's. |
| `low` | A short tile: three places (left, middle, right), the icon beside the words. |
| `button` | A round button standing in C, when there is one. |
| `parts` | Each part the tile has and the key does not hide, at scale 1: `width`, `height`; for a level `reserve`, the width of "100%"; for a text `size`, its font size (a plain tile's name on an iPhone: 1.5 times that, as the tile is drawn over 1.8 times as big, so it is cut only under 6 points here, 11 on the screen); `keep` when it is never left out; for a name or a note of two words or more `two`, its size on two lines. |
| `spots` | Where a part stands when the key gives it no spot. |
| `order` | The order texts stack in when the key gives none. |

A width is measured once, at scale 1, and grows with the scale, as Inter does.

`two` has the `width` of the wider line, the `height` of both (each 1.08 times
the font size, on every tile) and `first`, how many words the first line has.
The words are parted at spaces. The break is the one whose wider line is
narrowest; of two within 0.01 of each other, the later. One word has no `two`
and is never hyphenated, and a value has none.

### The math

The numbers: 1.5 between two parts of a stack, 5 between the icon and the words
beside it, 5 between two places of one row, 1.5 from the tile's edge for a part
placed freely.

1. A part with a `dx` or a `dy` that is not 0 is placed freely (step 9). The
   others go on.
2. Order: the key's `order`, then what it does not name in the tile's own
   order. The icon is first unless the key names it.
3. Groups: parts with the same spot are one group. On a short tile the row
   does not count: parts of one column are one group.
4. A try gives every part a scale k and says where all land, or that they do
   not fit:
   - The room across of a row is C, less a button in that row: from the
     button's edge with 5 between. The button is in the row its middle is in,
     by thirds of T's height. On a short tile it takes its side of every group.
   - A group wants the widest of its parts, `reserve` counting for a value. It
     can do with less, as a text shrinks by itself: the name to 9 points and
     then cut, to 24 wide or its own width at 9 points if that is less; the
     value to 70% of k; the note to 80% of k. An icon does not. On a short tile
     a group is its icon, 5, and its words.
   - One group in a row has the whole room. A left and a right one share the
     room less 5: each what it wants when both fit, else half each, what one
     does not need going to the other, and neither under its least. With a
     group in the middle, half of it and the wider of its neighbors share half
     the room less 5, measured from C's middle to the nearer end of the room.
     Leasts that do not fit: no fit.
   - A text wider than its share is drawn smaller, down to its least; still
     wider, it is cut to the share (`cut`), and its rect is as wide as the
     share.
   - A try may have the name, the note or both on two lines: all of this then
     goes by the `width` and `height` of `two`.
   - Down: a group is its parts with 1.5 between. The top row starts at C's
     top, the bottom row ends at C's bottom. A middle one stands in the middle
     of the room left between what is over it and under it, where those overlap
     it across, the button too, with 1.5 between. On a short tile every group
     is centred down in C, and its icon and its words are centred on each other.
   - Across: a left group starts at C's left, a right one ends at its room's
     right, a middle one is centred on C (on the room beside the button on a
     short tile), moved off the middle only as far as a button in its row asks.
     In its group a text is at the left, the middle or the right by its
     column; on a short tile the icon is left of the words, right of them in
     the right place. The group is as wide as its widest part with `reserve`.
   - A group higher than its room by more than 0.5, or two groups, or a group
     and the button, on each other by more than 0.25: no fit.
5. The ladder, for a set of parts. With a the scale a part asks for: for i = 0
   to 8, k = 1 + (a - 1) * (8 - i) / 8 where a is over 1, else a. (With no part
   over 1 only the last of these.) Then k = min(a, 1) * (25 - n) / 25 for n = 1
   to 5, or to 12 for the last set. The first try that fits is the layout,
   unless a text is poor in it ("Two lines" below).
6. The sets: all parts; without the note, unless it is kept or alone; without
   the icon too, unless it is kept, alone, or asked bigger than every text. The
   last of them shrinks to 52%, the ones before to 80%.
7. Nothing fits: the icon and one text to 52%, the name, or the value where it
   is asked bigger.
8. Not that either: one part alone at its spot in C (beside the button on a
   short tile), as big as C lets it be up to what it asks. It is that text, or the icon where the icon is kept or asked bigger.
9. A free part has the scale it asks for, less only to fit T less 1.5 a side.
   Its spot anchors it in `frame` as in step 2 of "The math" above, with its
   drawn size (the name too), then it moves by (dx * T.width, dy * T.height) and
   is held 1.5 inside T. So `mc` with dx = x - 0.5 and dy = y - 0.5 has its
   middle at x, y of the tile. It may lie on other parts.

#### Two lines

A name or a note with `two` is poor on one line when it is cut, or drawn at
under 88% of its k (One Look's own rule for a name). A text is better on two
lines when it is whole there and cut on one, or else when it would be whole at a
scale over the one line's by more than 0.001: that is the scale it is drawn at,
or where it is cut the width it got over its width at scale 1.

- In the first try that fits, with a poor text: the same k again with the
  poor ones on two lines, both, then the name alone, then the note alone. The
  first that fits, where each of them is better and the name is not cut, is
  the layout.
- Else, only when the name is cut on one line: the tries after it, down to
  80% (n = 5) and no further, with the name on two lines. The first that fits
  where it is better and not cut is the layout.
- Else the first of all these that fits, is better and is still cut. Else one
  line, as it was.
- Before that: a k at which nothing fits is tried with the name on two lines
  too. The first of these that fits, with the name not cut, is the layout when
  the name is better in it than in the first try that fits on one line, or when
  none does.
- When all parts fit, the name is cut, and the note may be left out: the set
  without the note is the layout if its name is on two lines and not cut.
- A text by itself, in step 8 or 9, that is poor on one line goes on two in the
  same room when it is better so, as big as the height lets it be up to what it
  asks, but not under 80% of that (of 100% where it asks for more).

Each line stands at the text's own side or middle of its rect, half of it high,
and is cut by itself where it is wider than the rect: a name in its middle, a
note at its end.

`expected` holds each drawn part's `rect` (a value's is its own width, not its
`reserve`), the `scale` it is drawn at, its `spot`, its `align`, whether it is
`free` and whether it is `cut`, and `lines` 2 when it is on two lines; the
parts `dropped` for lack of room; and `full`, whether every part is there at the
scale the key asks for.

### What a plain tile puts in

- Short (`low`): under 4 rows and wider than 1.25 times its height.
- With i = the device's inset for the tile (the `insetK` share of its short
  side, held between `insetMin` and `insetMax`): `frame` is T less i a side. C is
  the same on a tile that is not short. On a short one it is T less
  max(4, 12% of the height) at the sides and min(i / 2, 8% of the height) at
  the top and bottom.
- The bar takes its height and gap from C's top, or from its bottom when
  `parts.bar` puts it in the lower half. A short tile has no bar.
- The round button stands at C's top right, on a short tile in the middle of
  the right side, or where `parts.button` puts it. A short tile with under 36
  left beside it draws none.
- The icon: the ink of its symbol in the centred layout's glyph box (with
  "100%" as a light's value, so it does not change with the level). A person's
  photo is the whole box, and is kept.
- The name: One Look's name size, 1.18 high on a tile that is not short, 1.16
  on a short one, medium, or semibold on a short one, unless the tile says.
- The value: a number at the figure size with its unit, one line of the figure
  size high; a word at the word size, 1.2 high. A light and a value in percent
  have `reserve`, and the height of a number. A word with a short form takes it
  when it is wider than C.
- The note: the word size, 1.2 high.
- Spots: icon `mc`, name `bc`, value `tl`; on a short tile all `ml`. The note
  is with the value. Order: value, name, note; short: name, value, note.

### What a tile with buttons puts in

The sizes are the ones its face has without a key, and its buttons do not move.
A text's line is 1.2 times its size high. With w, h the tile and m the smaller:

| Face | C | Short | Sizes | Spots and order |
| --- | --- | --- | --- | --- |
| Slider, speaker | T less 6% of w at the sides, 8% of h at the top and bottom. Its play button is `button`. | As a plain tile. | Icon box 0.297 m; value 0.21 m, 9 to 13; name 9. `reserve` is "100%". | Icon `tc`, the rest `bc`. Value, name. |
| Two buttons | The words' box of the face. Buttons at the right: less 8% of h at its top and bottom. | Buttons at the right: yes. Else by the box, with the tile's rows times its share of the height. | With b the box's height: value 0.42 b (0.36 between two buttons), 9.5 to 24; name and note 0.26 b, 8 to 11; icon box 0.5 b, up to 24. | All `ml`, between two buttons `mc`. Value, name, note. |
| Player, a bar | From the cover's left to the words' right, the cover's height. | Yes. | Cover: the face's; title 0.31 h, 9 to 14; artist 0.76 of the title, 7.5 or more. | All `ml`. Title, artist. |
| Player, tall | The words' width, from 7% of m to the words' foot. | By C, as two buttons. | Title 0.085 w, 9.5 to 15; artist as above; cover the smaller of 0.55 of C's height and 0.6 of its width; no cover: the face's symbol. | Icon `mc`, the rest `bc`. Title, artist. |

- The player's title is its `name`, the artist its `state`.
- A tall player's cover fills the tile until the flow has an entry for `icon`.
- Two buttons under a narrow box, or one over and one under the words, draw no
  icon until the flow has an entry for `icon`.
- The tile's name color, icon color, name weight and name design apply.
- A slider draws its parts two times, on the glass and on the light, each cut
  at the light's edge, at the same places.

### What an older app draws

`parts` made from the flow: each part's spot, move, scale (held to 0.8 to 1.5)
and `hidden`. Parts that stand in one column take a row each, in the order they
stand: the later ones move down, and up again from the bottom, and one that
left its row leans back to it with a `dy` of 0.12. An icon with one text in its
column is no bigger than 100%, with two no bigger than 80%. The note stays in
the value's line, as that app has it. The bar and the button stay as they are.

### The flow's files

`flow-*.json`, with `name`, `about`, `device`, `tile`, `states` and `arrange` as
above, `face` (`plain`, `slider`, `steps` or `player`), `zoom`, `input` and
`expected`. They were cut without a symbol set, so every symbol is as wide as
high. An app checks the math from the file's own `input` against `expected`,
within 0.001. A test over the whole folder has to take these files apart from
the others by their name.

| File | Covers |
| --- | --- |
| `flow-left.json` | The Left look on a thermostat: the icon at the top left, the value, the name and the note in one stack at the bottom left. |
| `flow-left-iphone.json` | The Left look on an iPhone tile: the same stack, laid out in the virtual watch tile's points. |
| `flow-big-value.json` | The Big value look on a lit light: the value asks for 190% and comes back until 100% would fit across. |
| `flow-big-value-iphone.json` | The Big value look with room for all it asks: the value at 190%, a long name cut to the tile. |
| `flow-corners.json` | The Corners look with a word beside the icon: all three shrink, and the word more by itself, to no less than 70% of that. |
| `flow-corners-iphone.json` | The Corners look on an iPhone light, under its bar. |
| `flow-name-top.json` | The Name top look: the name over the icon over the value, so all get smaller together. |
| `flow-big-icon.json` | The Big icon look: the icon at 160% in the room over the name. |
| `flow-icon-only-iphone.json` | The Icon only look: one part alone in the middle, clear of the round button. |
| `flow-text-only.json` | The Text only look beside a fan button: three texts stacked, nothing in the button's way. |
| `flow-empty.json` | A flow with no part changed: every part at the spot a tall tile gives it, the note with the value. |
| `flow-order.json` | An order of its own: the note over the name over the value at one spot. |
| `flow-order-icon.json` | The icon named in the order stands between the texts of its stack. |
| `flow-bold.json` | Bold on and off: the texts are measured in the weight they are drawn in. |
| `flow-scale-limits.json` | The smallest and the biggest size: 60% and 240%. |
| `flow-free.json` | An icon placed freely: its middle is at 30% across and 60% down, at the size it asks for, and the others do not make room for it. |
| `flow-free-edge-iphone.json` | Two texts placed past the corners: each is held 1.5 points inside the tile. |
| `flow-note-apart.json` | The note at a spot of its own, beside the icon. |
| `flow-note-left-out.json` | No room for four parts one over the other at 80%: the note is left out. |
| `flow-note-kept.json` | The same tile with the note never left out: the icon goes instead. |
| `flow-icon-left-out.json` | Three parts that do not fit a tiny tile at 80%: the icon is left out. |
| `flow-icon-kept.json` | Parts asked at 200% on a tiny tile, the icon never left out: they come back to 100%, then all three shrink together. |
| `flow-level-keeps-room.json` | A light at 5%: its value stands in the room 100% would need, at the right edge. |
| `flow-light-off-iphone.json` | A light that is off: its word stands where its level would, so nothing moves when it goes on. |
| `flow-short.json` | A short tile: the icon beside the words, the name over the value there. |
| `flow-short-iphone.json` | A short iPhone tile: every part in the middle, the icon beside the words. |
| `flow-short-three-places.json` | The three places of a short tile: only the column of a spot counts. |
| `flow-short-big-value.json` | The Big value look on a short tile: the name, the value and the note in the middle, the value back from 190% until they fit. |
| `flow-short-button.json` | A short tile with a fan button: all three places are in the room beside it. |
| `flow-short-long-name.json` | A long name and a value on one line: the name shrinks to 9 points on two lines and each is cut, the value is whole. |
| `flow-short-name-iphone.json` | An iPhone draws a tile bigger than it is laid out, so a name in a low tile gets smaller on its one line where a watch would cut it. |
| `flow-tiny.json` | Two by two cells, which is not short: the icon over the name. |
| `flow-bar-moved.json` | The bar moved to the bottom by the key's own parts: the texts stand over it. |
| `flow-button-moved-iphone.json` | The fan button moved to the bottom left: the bottom row starts beside it. |
| `flow-person-photo.json` | A person's photo is the icon: the whole square, never left out. |
| `flow-slider.json` | A slider tile: its parts at its own sizes, in its own padding. |
| `flow-slider-iphone.json` | The Big value look on an iPhone slider. |
| `flow-slider-short.json` | A short slider: the icon beside the words, the value over the name. |
| `flow-speaker.json` | A speaker's slider with its play button: the top row ends beside it. |
| `flow-steps-side.json` | Two buttons at the right: three places in the room at their left. |
| `flow-steps-under-iphone.json` | Two buttons under the words: three places in the room over them, the icon drawn as the key names it. |
| `flow-steps-stack.json` | A shade's buttons over and under the words: the room between them. |
| `flow-steps-short.json` | A small tile with two buttons: the note and the icon are left out and the name is cut. |
| `flow-player.json` | A player's bar: its cover is the icon, the title over the artist. |
| `flow-player-big-iphone.json` | A tall player: nine places in the room over its buttons. |
| `flow-two-lines-short.json` | A name on two lines beside the icon of a short tile, where one line would cut it: at full size, over the value. |
| `flow-two-lines-short-iphone.json` | The same on an iPhone tile, a number with its unit under the two lines. |
| `flow-two-lines-stack.json` | A tall tile with no height to spare: the icon, the value and the name get smaller together until the second line fits. |
| `flow-two-lines-big-value.json` | The Big value look on a short tile: the value comes back from 190% as far as the name's second line asks. |
| `flow-two-lines-big-icon-iphone.json` | The Big icon look on an iPhone tile: the icon comes back from 160% for the second line. |
| `flow-two-lines-beside-value.json` | The Corners look on a short tile: the name on two lines beside the value, which is whole. |
| `flow-two-lines-note-left-out.json` | The note is left out before a name is cut that has room for two lines without it. |
| `flow-two-lines-note-kept.json` | The same with the note never left out: two lines do not fit at 80%, so the name stays on one and is cut. |
| `flow-two-lines-one-is-enough.json` | A name one line holds at 90% stays on it. |
| `flow-two-lines-one-word.json` | One long word stays on one line, and is cut there. |
| `flow-two-lines-still-cut.json` | Two lines that are too wide as well: more of the name is read, so each is cut. |
| `flow-two-lines-right.json` | Two lines at the right edge, the value over them. |
| `flow-two-lines-slider.json` | A slider tile's name on two lines. |
| `flow-two-lines-steps-iphone.json` | The words' room of two buttons on an iPhone tile: the icon at 160% leaves one line no room, and two lines stand beside it. |
| `flow-two-lines-steps-low.json` | A room too low for two lines: the name stays on one and is cut. |
| `flow-two-lines-player.json` | A tall player's title on two lines, broken where the wider one is narrowest. |
| `flow-two-lines-free.json` | A name placed freely that asks for 240%: it is bigger on two lines than on one, inside the tile. |
| `flow-two-lines-note-free.json` | A note placed freely on two lines. |
| `flow-two-lines-alone.json` | A name alone in a tile of three by two cells. |

To rewrite them: `WA_WRITE_ARRANGE_FIXTURES=1 npx vitest run
test/arrange-flow-fixtures.test.ts`, then read the diff.
