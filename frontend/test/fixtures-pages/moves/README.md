# Moving rules

How tiles move on a page in the page editor, for the panel (`src/watch-pages/page-moves.ts`)
and the iPhone app (`PageEditRules.swift`). Both read these cases and the sizes in
`src/watch-pages/page-moves.json`. The panel's copies lead: the app copies this folder and
that table byte for byte.

A rule changes in this order: this page, the TypeScript, a case, then
`WRITE_MOVE_CASES=1 npx vitest run test/page-moves.test.ts` to write what the cases now expect.
Read the difference before you commit it, then copy the folder and the table to the app.

## A case

One case to a file. `many/many.json` is a list of 240 rolled ones in the same shape.

```json
{ "name": "...", "device": "iphone", "rows": 22, "one": false,
  "tiles": [{ "id": "a", "kind": "light", "control": "slider", "group": "g", "fixed": true, "hidden": true,
              "col": 0, "row": 0, "colSpan": 6, "rowSpan": 4 }],
  "move": { "do": "drop", "...": "..." },
  "expected": { "how": "swap", "places": { "a": { "col": 0, "row": 0, "colSpan": 6, "rowSpan": 4 } },
                "changed": ["a"], "with": "b", "sized": true, "keep": {}, "sides": true, "full": "screen" } }
```

- `rows`: what the real screen shows. `one`: the page is one screen. `tiles`: in the page's order.
- `live`: for a live tile, the id of the face it is drawn as.
- `kind`: the entity id before its dot (`divider` is a header). `control`: what the tile is under the
  finger after the app's own checks, absent for a button.
- `places`: every tile after the move. `changed`: the ids whose place is another, in page order, an
  added tile last. Keys with nothing to say are left out.
- `{ "do": "gaps" }` and `{ "do": "blanks" }` expect `{ "gaps": [places] }`.

| `do` | Fields |
| --- | --- |
| `drop` | `id`, `x`, `y` (the finger), `left`, `top` (the held tile's corner), `keepSizes` |
| `dropMany` | `ids`, `cols`, `rows` (how far), `y` (the finger) |
| `pull` | `id`, `side` (`left`, `right`, `top`, `bottom`, `corner` = bottom right), `cols` (right is plus), `rows` (down is plus), `onlyThis` (Option) |
| `size` | `ids`, `cols` and or `rows`, `by` (they are a difference, not the size) |
| `step` | `ids`, `to` (`left`, `right`, `up`, `down`) |
| `add` | `tile` (no place; with `colSpan`, `rowSpan` it wants that size), `at`: `{x, y}`, a gap, `"end"` or absent |
| `remove` | `ids` |
| `close` | `at` (a place) |
| `tidy`, `fit`, `fill`, `pack` | |
| `settle` | `first` (ids), `was` (tiles before the merge) |

## Words

- Everything is in cells: 12 columns, square cells, column 0 and row 0 at the top left. A point on
  the line between row 3 and row 4 has `y` 4, in the middle of the gap. All places are whole numbers,
  only points have fractions. `round` is JavaScript's: a half goes up, also under zero.
- `under(t)` is `row + rowSpan`, `right(t)` is `col + colSpan`. Bottom of the page: the greatest `under`.
- Two tiles meet when they share a cell.
- **Ties go to the first**: the first tile in the page's order, the upper row, the left column.
- Sum of shares: `share(total, weights, least)` gives each `max(least, floor(total * weight / sum))`,
  then hands out what is missing one by one, each to the one that is owed the most
  (`total * weight - has * sum`), or takes what is over from the one owed the least that is above its least.
  When the leasts are more than `total` it gives nothing. Use whole numbers all through, no floats.

**Limit.** On a page that scrolls there is none. On one screen it is `rows`, or the page's length before
the move when that is more: an old page that is too long gets no longer, and is not squeezed by a move.
No tile a move places ends under row 200, unless it did before.

**Block.** The tiles of one group are a block. So are tiles that lay on each other before the move, unless
one of them is moved and the other is not. A block goes up and down as one. In every rule under this line,
"tile" for what goes up, down, or is dropped on means its block.

**Locked.** Nothing around it changes this tile's width or height: a header (`divider`), a `designer` tile,
a `fixed` tile, and a tile that ends past column 12.

**Moved tiles are pulled in** first: width at most 12, then left until it ends at column 12. A header gets
column 0 and width 12. A tile that is not moved keeps its column and spans, whatever they are, and goes up
and down with its rows.

**Works.** `works` in the table lists the sizes at which a control is one (`rows` and up, or `rows` to `to`).
Anything else always works.

**Least width** of a tile: its width when locked. Else go down from its width one by one while it is above
`minCols` and, when its control works now, while it still works one column narrower. **Least height** is the
same with `min`, `give` or `hard`, as the rule says.

**Too small**: narrower than `minCols`, lower than `hard` (or than it was before, when that is less), or its
control worked before and does not at this size.

**Cut**: a line from 0 to the bottom of the page that no block crosses. **Band** of some tiles: the part between
the nearest cut at or above their top and the nearest at or below their bottom, with every tile that starts in it.

**Row mates** of a tile: the tiles with its top and height that stand in one unbroken run with it. Locked tiles
are no row mates, and a locked tile has only itself.

**Alone**: a tile (or block) 12 columns wide that is the only thing in its band.

## The sizes table

| Field | Meaning |
| --- | --- |
| `cols`, `short` | size of a new tile; `short` is also the most height it keeps in a row of its own |
| `rows` | its natural height, used for a gap |
| `min` | one screen takes rows down to this first |
| `give` | a neighbor that grows takes rows down to this |
| `hard` | nothing takes it lower |
| `max` | one screen grows it no taller |
| `weight` | how much height it wants: the row with the least height for its weight grows first |
| `minCols`, `snug` | narrowest at all, and narrowest it stays when a neighbor grows |
| `perRow` | most of its kind beside each other when a new one is added |

A tile with `live` (the face it is drawn as, `control` `live`) has the sizes of that face in
`live-tiles.json`, for the page's device: with `first` its first size, `low` the least height and `narrow` the
least width among its `least`, `cols` and `rows` and `short` are `first`, `min` and `give` and `hard` are `low`,
`max` is `max(first height, low) + 2`, `weight` is five times the first height, `minCols` and `snug` are
`narrow`, `perRow` is `floor(12 / first width)`. It **works** at a size at least as wide and as high as one of
its `least`. A `live` that is no face of the table is not read.

Name of a tile's sizes: `kindControls["<kind>.<control>"]`, else `controls[control]`, else `kinds[kind]`, else `button`.

## Parts that the moves share

**Take out** a tile. With row mates: they take its width, `share(whole run, their widths, their widths)`, unless
that would part a group; then a hole stays. Without: when nothing else is in its rows, those rows close.

**Fit** (one screen only; does nothing when the page is within the limit). Until it is, take one row away: each
tile on it gets one lower and all under it go up. Which row: the one whose tiles have the most to spare, where a
row has what its poorest tile has (`height - least height`), and an empty row has 99. Three passes, each only
when the one before found no row with something to spare: least height by `min` and no row with a spared tile on
it; by `hard` and the same; by `hard` and any row. `gentle` is one pass: by `give`, sparing. A row whose loss
would part a group is passed over. No row found, or a page more than 200 rows over: it fails, and the move is `full`.

**Fill** (one screen, and only when the page was `rows` long or more before). Until the page is `rows` long: the
row with the lowest score gets one taller. A row's score is the greatest `height / weight` of its tiles. A row
does not count when it is empty, or has a spared tile, a locked one, one at its `max`, or one whose control works
now and would not one row taller. No row: stop. Compare by cross multiplication.

**Pack** (watch). Again and again, from the first block to the last, each goes up as far as it can: to row 0 or to
the lowest `under` of the tiles over it that share a column. Until none moves.

**Settle** with some tiles first. They stay. Every other block, sorted by its box's top, then left, then order,
goes down until it meets none that is placed; the way down is `under(the other) - top`, the least of all it
meets, and then again.

**Tall enough** for a tile that is too small only by height: one to five more rows, the first at which it is not
too small, by "taller" below. It must get all of them.

**Sound**: no two tiles meet that did not meet before, and every group that hung together edge to edge still does.

**Finish.** On a watch the result is packed, and packing alone is no change except for Close and Tidy up. On one
screen that was full (packed) it is filled, packed, fitted and packed. Then it must be sound, inside the columns, in
the limit (measured on the packed page for a watch) and
another page than before. Else this way of moving counts as not possible, and the next one is tried. When all
fail, the answer is `none`, or `full` when something failed for want of rows. Both leave every tile where it was.

## Dropping one tile

In this order, the first that is possible:

1. **`free`.** The held corner, rounded, held inside the columns and between row 0 and the limit (bottom of the
   page plus 6 rows when it scrolls). Another place than now, and it meets nothing: there, in its own size.
2. **`line`.** The nearest cut is less than `lineReach` from `y`, and `x` is between -1 and 13: a row of its own
   (below).
3. The finger is over the cells the tile had: `none`.
4. Over another tile (the last in page order that covers the cell):
   - **`beside`** when the finger is within `min(sideReach, width * sideShare)` of its left or right side. Not
     when the held tile is alone and the other is taller than `tallForBeside`.
   - **`swap`**.
5. **`free`** in a smaller hole: from the cell under the finger grow by one to the right, down, left, up, round
   and round, while it is free and no bigger than the tile (down to the limit, or 8 rows under the page). At least
   2 by 2, and not too small for the tile. Not with `keepSizes`, not for a locked tile.

**A row of its own.** Take the tile out (a cut under rows that closed goes up with them). Everything from the cut
down goes down by the new height. The tile gets column 0, width 12 and the lower of its height and `short`. It
keeps its column and size when it had its band to itself, when it is locked and with `keepSizes`. For one that had
its band to itself a cut in or at the edge of that band is not possible. Then fit, sparing the tile, and fill.

**Beside** tile o. Neither may be locked. Take the tile out. The row mates of o may be 3 at most, and together at
least 3 columns for each tile the row will have. The tile goes before or after o with o's top and height. Widths:
`share(run, each width times the number of mates, and the whole run for the new one; least = the lower of its width
and minCols)`. Then tall enough; nobody in the row may be too small. Fill.

**Swap** of tiles A (held) and Z:

1. Not in one band, and A or Z is alone: the two bands trade places with all that is in them. What is between
   moves by the difference.
2. Two single tiles of one size, or two that are not locked and without `keepSizes`: each gets the other's place
   and size, then each is made tall enough. `sized` when the sizes differ. `keep` is then the page by rule 3 with
   the strict check, when that is possible: "Keep sizes".
3. Both keep their size. Two row mates change their order in the row. Else each box goes to the other's top left
   corner, held inside the columns; settle with the two first; then rows that came empty close, the lowest first,
   until there are as many empty rows as before. Not when a third tile went down by more than the taller of the
   two, or, strict, when the page got more than 2 rows longer. Then fit and fill, sparing both.
4. When 3 is not possible, Z is in A's band and they share no column: that band is mirrored left to right.
   `sides`.

Rule 3 is asked strict. Without `keepSizes` it is asked once more, not strict.

**A group** (or a tile in one) is dropped as a block that keeps its sizes: 1 as a whole, 2 as rows of its own like
several tiles, 3, then swap by rules 1, 3 and 4. When a tile is dropped on a group it trades with the group.

## Several tiles

Every picked tile brings its group. **Free**: all go the same way, by `cols` and `rows`, no further than the page's
edges, when they meet nothing there. Else **`line`** at the cut nearest to `y`, asked of the page without them, at any
distance: not possible when that cut is within the rows they are in. The rows they leave empty close, rows open at
the cut for their whole height, and they stay to each other as they were. Fit and fill, sparing them. They never swap.

## Pulling an edge

A tile that was off the grid is pulled in first and settled. `cols` counts for the left, right and corner, `rows` for
the top, bottom and corner. A header and a fixed tile do nothing.

- **Wider**, all in its rows being its row mates: the ones on that side share what is left by their widths, each at
  least the higher of its least width and the lower of `snug` and its width. While that is too much, the outermost
  goes to the next row. When the next row is one run of the same kind and height and has room (`count * snug <= 12`),
  they join it with even widths; else a row opens there, 12 wide for several, at least 6 for one; fit gently,
  sparing the pulled tile. Not possible: one column less, and so on.
- **Wider** in any other row, and **narrower**: the edge moves. It stops at the neighbors' least width, or at its own.
  When it gets narrower, neighbors that touch the edge and are inside its rows take the room, all or none.
- **Taller**: as far as there is free room under it nothing else moves. For the rest, what is under it goes down, and
  tiles that end on the same line get as much taller, unless locked or their control would stop working. On one screen
  fit gently, sparing those. Not possible: one row less, and so on.
- **Shorter**, down to its least height by `hard`: room stays under it, but of the rows it leaves those that no tile is
  on any more close, and then the page fills, sparing it. One row less when it would part a group.
- **Top edge**, a row at a time: up into free room; else, when the top is a cut and other tiles end there, the line
  moves: all tiles that end there and all that start there trade a row. Down works the same way, or the tile gets
  lower by itself. Never under anyone's least height by `hard`.
- **Only this** (Option): the tile gets the size, between its least and the page's edge, and the others settle under
  it. Not possible when a tile that starts higher is in the way. The top edge: only into free room.
- **A designer tile** keeps its shape: 6 by 4 can be 3 by 2, 9 by 6, 12 by 8. The nearest to what was pulled, by the
  top and bottom edge in rows, by the left and right in columns, by the corner in the one pulled further for its size.
  Else the next size nearer to its own. As "only this", and then the rows it leaves with no tile on them close.

`how` is `size`. With `full: "screen"` it grew only part of the way.

**Exact sizes.** One tile: the right edge, or the left when it ends at column 12 and does not start at 0; then the
bottom edge. Several: widths run by run, where the picked ones get the size and their row mates share the rest down to
their least as in "wider"; heights one after the other as "taller" and "shorter", sparing all picked ones. When one
cannot get it, nothing changes: `full` with `"row"` for a width and `"screen"` for a height. Locked tiles are passed over.

## Arrows

A tile off the grid is only pulled in by the first step, and what is then under it settles: `free`. Else:

Left and right: one column when that is free, else swap with the nearest tile that way in its rows. Up and down: one
row when that is free (not on a watch, which would pack it back; not under the bottom of the page). Else, with others
in its band, a row of its own over or under the band. Else swap with the nearest tile over or under it. Several, or a
group: one cell when free, else for up and down rows of their own at the next cut beyond them.

## A new tile

Size: `cols` by `short`, or the size it asks for. A header is 12 wide.

- **No place given**: the first free room of its size, row by row, in the page as long as it is (to `rows` on one
  screen): `free`. Else beside the last tile of its kind whose run has fewer than `perRow` and is all `mates`,
  the tiles that came just before it in the same visit, at the right end: `beside`. A tile that was there before them
  never gets smaller for it. Else a row of its own under the band of the last of its kind, or at the end: `line`. A copy (`keepsWidth`) is as wide there as it asks for, and any other tile 12.
- **At a point**: near a cut, a row of its own there. Over a tile: beside it, on the half the finger is on, when the
  new tile's `snug` is under 6, that of all in the run too, and `count * snug <= 12` (here a run needs 2 columns for
  each); else a row of its own at the nearest cut. On free room: the hole there, no bigger than its size, else a row
  of its own. More than 1 cell beside or over the page, or 2 rows under it: `none`.
- **In a gap**: all of its width, and its height up to `rows + 2`. Too small a gap: as with no place.
- **`"end"`**: under everything, 12 wide when `snug` is 6 or more, else 6.

On one screen the others give rows. When they cannot: `full`. "Make it scroll" is the same move with `one` false.

## The whole page

- **Remove**: take each out, then fill. Never refused. `how` is `page`, as for all of these.
- **Close** an empty place (`at`), `none` when a tile is on it. It ends at the bottom of the page at the latest. First
  its rows that no tile at all is on close. What is left of it is taken, by the first of these that is possible, where
  no locked tile changes and nobody it changes gets too small: (1) the run of tiles with its top and height on both
  sides of it: `share(run and place, their widths, their widths)`; (2) the tiles that end at its top, inside its
  columns and together as wide, get taller; (3) those that end at its left side, inside its rows and together as tall,
  get wider; (4) the same from its right side; (5) from under it; (6) the part between the nearest cut at or above its
  top and the nearest at or below its bottom is tidied as below, as on a page that scrolls, and what is under it
  follows; (7) only its bare rows are gone. Each is filled and fitted, and must leave fewer empty cells down to the
  bottom of the page than there were. A place under the last tile of one screen: fill whatever its length was.
- **Tidy up**: sort by the middle of the tiles. A tile joins the first row with fewer than 4 where it shares no column
  with anyone and is beside each by more than half of the lower one's height. Each row is laid from column 0: locked
  tiles and groups keep their size, the others share the rest by their widths. All get one height, at least that of
  the tallest locked one: on a page that scrolls the tallest of now, from `hard` to `max` of the row (the greatest of
  its tiles), then up to the first height at which all controls work. On one screen each row starts at `min`, the
  tallest give rows down to `hard`, or the least tall for its weight grow to `max`, a height at which a control does not
  work being no way up or down. Too much: `full`.
- **Fit** ("One screen" switched on): fit to `rows`. `none` when it fits as it is.
- **Fill**: fill whatever its length was.
- **Pack**: a watch page as it is to be saved. Every other move on a watch does it too.
- **Settle** after a merge: `first` are the tiles of the one who saves. Tiles that lay on each other in `was` and still do
  are left. With nothing to settle the page is not touched. Always gives a page: when it passes the limit and cannot be
  fitted it is given with `full: "screen"`.
- **Gaps**: from the top left, each free cell grows to the right, then down, and is taken; shown from 3 by 2. To `rows` on
  one screen, else to the bottom of the page. **Blanks** are the ones too small to be shown there that start above the
  bottom of the page: they can only be closed.

A hidden tile keeps its room: no rule asks whether a tile is hidden. A spacer is a tile like any other.

## What holds for every page and every move

The panel's test rolls 27,000 moves on made up pages. The app's test should check the same: no two tiles meet that did not
before; nothing moved is outside the 12 columns; one screen is never longer than its limit; a group that hung together
still does, and one that is moved keeps its sizes and its places to each other; a locked tile keeps its size and a designer
tile its shape; a control that worked still does, but for the tile that is pulled or sized; `none` and `full` change nothing;
a watch page comes out packed; two tiles that traded trade back to the same page.
