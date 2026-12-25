# An iPad page in fewer columns

An iPad page is stored in 36 columns, as it looks with the iPad on its side. These cases say how it is cut into
lanes, and where its tiles stand when there is room for 24 columns (held upright) or 12 (a narrow window). Both
are worked out each time a page is drawn. Nothing here is ever saved.

The same rules are written twice, function for function:

| | App | Panel |
| --- | --- | --- |
| Lanes | `Shared/Pad/PadLanes.swift` | `frontend/src/watch-pages/pad-lanes.ts` |
| Turning | `Shared/Pad/PadTurn.swift` | `frontend/src/watch-pages/pad-turn.ts` |

Run by `PadTurnTests` in the app and `test/pad-turn.test.ts` in the panel. The app's copy of this folder leads.

To change a rule: this file first, then both languages. In the panel's `frontend`,
`WRITE_PAD_CASES=1 npx vitest run test/pad-turn.test.ts` writes what the cases now expect. Read the difference, copy
the folder to the app (`scripts/sync-complication-fixtures.sh --pull`), and run `PadTurnTests`.

## The files

- `mocks.json`: the six pages of the mocks. `filled.json`: ready-made iPhone pages made to fill an iPad.
  `joined.json`: two or three iPhone pages side by side. `hand.json`: odd pages people make. `many.json`: rolled pages.
  Each case has the `tiles`, and where they stand `upright` and `narrow`.
- `lanes.json`: the `parts` of a page, and in `longer` how many rows each tile moves when one lane gets so many rows.
- `hidden.json`: the `tiles` of a page of which some are `hidden`, and where the others stand (`expected`, null for a
  hidden one). Run by `PadPageModelTests` (`PadGrid.pack`) and `test/pad-hidden.test.ts` (`padReflowPage`), written by
  `WRITE_PAD_CASES=1 npx vitest run test/pad-hidden.test.ts`.

A header is one row that belongs to what is under it. A hidden tile counts as one that is there, so nothing jumps to
another column on the day it shows. A place outside the page is first moved inside.

## Lanes

1. A part of the page is cut at columns 12 and 24 when no tile crosses them, over its whole height.
2. It is cut at column 18 instead when only that goes, or when a tile fills exactly the left or the right half. That is
   a page that was made to fill. A half is not cut again.
3. Else it is cut at rows no tile crosses, but only where that helps: neighboring rows that can be cut at the same column
   line stay one part, and so do neighboring rows that can not be cut at all. Then 1 again in each part.
4. What is not cut is a lane: 12, 18, 24 or 36 wide. A page of 12 columns is one lane.
5. All lanes together are the whole page. Free rows at the end belong to the lane above them. A lane without tiles is a
   free column.
6. When a lane gets longer, what is under it moves down as far as the page needs: not at all while a lane beside it still
   reaches further down.

## Turning to 24

1. A page that fits in the columns there are is left alone.
2. A part of 24 columns goes on top and stays just as it is. Parts next to it go under it.
3. The first two lanes of 12 stay beside each other. The last one is shared over both columns, so that they end near each
   other: its first part left and the rest right, or each group of rows where the page is shortest. When that stays very
   uneven, one lane goes on into the next instead, as text does in the columns of a newspaper.
4. What stands in one row stays in one row. A header stays with the row under it, and with all it heads when it can. Empty
   rows close.
5. A page made to fill has tiles that were grown. Its halves go under each other over the whole width, a third wider and a
   little lower, so that the page fills the upright screen too. When that gets too long, or when the halves are just one row
   (under 12 rows), they stand beside each other at 12 wide and get higher, up to one and a half times.
6. Rows over all 36 columns get narrower. A tile of 12 columns or more never gets under 12, and one of 6 or more never
   under 6, as many looks need that. The others in the row give more. When there is no room for that, the row is broken.
   When that would leave a few narrow tiles alone in a row, wide ones go down to 9 instead, so a narrow side bar stays
   beside the rest. When even that does not go, narrow tiles that stood under each other go beside each other.
   Such rows get higher, up to one and a half times, until the page fills as much of the upright screen (32 rows) as it
   filled on its side (21).
7. Uneven columns would leave a hole when something wide comes next. Over 4 rows, the columns go under that wide part
   together with the columns there, or else the last tiles are put over the whole width. Those also go over the whole
   width when the hole is as high as they are: the third of three tiles in a row, above a header.
8. A row in which no tile changed its width keeps its height. The tiles of other rows never get
   under 5 rows (6 when narrower than 12), or under what they had. A narrow tile never grows to more than about twice as
   high as wide. A header keeps its one row, right above what is under it.

## Turning to 12

1. A page that fits in 12 columns is left alone.
2. Every lane goes under the one before it, from left to right and down. Lanes of 12 stay as they are.
3. Halves of 18 go back to 12 wide, with their heights. Only a narrow tile that was grown very high gets lower.
4. Wider parts get as narrow as rule 6 above allows, or their rows are broken. From 24 columns they get three fifths as high,
   from 36 about half.

Always: each tile is there once, inside the columns, on no other tile, and the same page gives the same answer.

## Hidden tiles

1. A lane without a hidden tile stays as it is, holes too. The others close up as an iPhone page does: tiles go to the
   first free place under the header over them, which may be in another column.
2. In a lane with a header that is not as wide as the lane, and in one where rule 1 would put two tiles on each other, each
   tile keeps its columns and goes up as far as everything over it did.
3. What is under a lane goes up as far as everything over it went up. Nothing beside it moves.
