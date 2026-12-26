# Moving rules for an iPad page

How tiles move on a page of 36 columns, for the panel (`src/watch-pages/pad-moves.ts`) and the iPad
(`Shared/Pad/PadMoves.swift`). The panel's copy leads: the app copies this folder byte for byte.
`sync-complication-fixtures.sh` in the app does that. Android does not read it.

The rules of an iPhone page are in [`../moves/README.md`](../moves/README.md), and how a page is cut into lanes is in
`../columns/README.md`. This page says only what is more. A page of 12 columns gets the same answers as ever.

After a rule changed: this page, the TypeScript, a case, then
`WRITE_MOVE_CASES=1 npx vitest run test/pad-moves.test.ts`. Read the difference, then copy the folder to the app.

## A case

As in `../moves`, with `"columns": 36`. `many/many.json` is a list of 200 rolled ones. A case with no `columns` is an
iPhone page that tiles of an iPad page come to. Besides the moves there:

| `do` | Fields | `expected` |
| --- | --- | --- |
| `add` | `tile.near`: the id of the picked tile | as ever |
| `ends` | `rows`: how tall a place is | `{ "gaps": [places] }` |
| `join` | `tiles` with their places on the page they come from | `{ "places": {}, "scrolls": false }` |

## The one idea

**A move happens in one lane.** The page is cut into its lanes, and the move is the iPhone's, in the lane it is in, as
if that were a page of its own: 12, 18, 24 or 36 wide, its top left corner at 0. Where a rule of the iPhone says 12, it
is the lane's width. A row holds 4 tiles for every 12 columns. So a header is as wide as its lane, a row of its own too,
and what goes down goes down in that lane.

**The other lanes stay as they are.** Only these may move too:

- What is under the lane in the same part of the page. When a lane gets longer the free rows under it are taken first,
  and the rest goes down as a whole. When it gets shorter, what is under it comes up.
- On one screen, lanes over and under each other share its rows (below).

**No line goes through a group** that hangs together: for the cut it counts as one tile, as large as its box.

**Every result is checked on the whole page**: no two tiles meet that did not before, all moved ones are inside the 36
columns, no tile is lost, groups still hang together, and one screen is no longer than it may be. Else the next way
is tried, as on an iPhone.

## Which lane

- Under a point: the lane at that column and row. A little over or under the line between two parts (`lineReach`) it is
  the narrower lane, when the tile is no wider than that: under a wide TV a tile goes to one column, not across both.
- **Near under a lane.** A tile let go up to 3 rows under the last tile of a lane goes right under it.
- To another lane a tile goes only when a person drags it there, or with an arrow at the edge of its own.

## Dropping a tile in another lane

The first that is possible:

1. **`free`**, **`line`**, **`beside`** or a smaller hole, as in `../moves`, with these for the row of its own: a tile
   that was as wide as its lane and alone in its rows is as wide as the new one, and keeps its height when that lane is
   as wide. One that was alone but not as wide keeps its size.
2. **`swap`** with the tile under the finger:
   1. as large as each other: they trade places;
   2. the held one is all its lane has, more than half as long as the other lane, and both are columns side by side of
      one width: the columns trade places with all in them (`sides`), so no column is left half empty;
   3. the held one is alone in its rows and as wide as its lane, and both lanes are of one width: the rows trade, with
      all in them;
   4. each gets the other's place and size (`sized`, with `keep`), when both lanes are of one width or both places are
      12 wide at most, and nobody gets too small;
   5. both keep their size and take the other's corner.
3. **`line`** at the nearest line of that lane, however far. So a tile always lands in the column it is let go over.

What it leaves closes as when it is removed. **A tile wider than the lane** under the finger goes to free room at one of
the page's lines (0, 12, 24, and 0 and 18 for one that is 18 wide); else, in the nearest part of the page that holds
both: its sides trade (`sides`), or its rows do.

**Several, or a group**: in their own lane as ever. In another they stay to each other as they are: there when that is
free, else in rows of their own at the nearest line. Picked in more than one lane, they move in the part that holds them
all, sideways by whole columns of 12.

## Edges and sizes

Inside its lane an edge moves cell by cell. **Over the line of its lane it rests** at 12, at 24 or at the edge of the page,
whichever is nearest, and at 18 when that half of the page is free. So less than half a column too far does nothing. What
is in the way in the other lane goes down. A tile there that starts higher gets shorter first when it can. **Back over a
line**: what was only held down by the wide tile comes up.

Plus and minus go cell by cell, and at the lane's edge to the next of those lines.

On one screen no tile gets taller than the screen, whatever size is typed.

## Arrows

In the lane as ever. **At its left or right edge** the tile goes into the next lane: it trades with one as large beside
it, else it goes where it is, or between the rows there. **Up and down** past the end of its lane: a tile as wide as the
part trades with the rows over or under it. Another goes into the lane there, when that is no wider than its own.

## A new tile

At a point or in a gap: in that lane. Else, the first that is possible: in the lane of the picked tile (`near`); in that
of the last of its `mates`, while the lane gets no longer; then lane by lane: one with nothing in it, one with room
under its last tile, one at the foot of the page. Of those the one with the most rows free, then the narrowest.
Under all others in a lane that is 24 or 36 wide it is 12 wide, so the next one goes beside it. One that asks for more
than 12 columns takes the first free room at 0, 12 or 24 (18 wide: 0 or 18), else it goes under everything.

## The whole page

- **Remove**: in each lane as ever. When a lane has nothing left, or a wide tile went, what is under it in those columns
  comes up.
- **Close** an empty place: in its lane. Under a lane that ends early, its tiles grow into it as far as they go: to
  the most of their kind, and one that is taller already to the length of the screen.
- **Tidy up**: each lane by itself, and no free rows between parts under each other. Rows keep the height they have, so a
  large map stays large and the scenes under it low; free rows are given out as on an iPhone. Only a lane that is too long
  for the screen shares its rows anew. A tile taller than its kind gets may stay so: a photo as tall as the screen is
  meant to be.
- **Settle** after a merge: as ever, on the whole page.
- **Gaps** and **blanks**: of every lane, down to where the lane under it starts, or the page ends. **Ends**: a place under
  each lane at the foot of a page that scrolls, unless it has a gap there.
- **A tile wider than 12** that is 6 wide at least by its kind (a camera, a map, a list) may be as much taller: its
  `max` and `weight` times its width by 12, rounded down.

## One screen

**A page is full with 21 rows, on every iPad.** That is how long pages are made, and on a larger iPad their rows are drawn
taller until they fill it (at most 1.25 times). So with `rows` over 21 a move is tried as if the screen had 21, or as many
as the page has now when that is more. Only what is `full` there takes a row more, one by one, up to `rows`. Gaps and
blanks end there too: under a full page there is no empty place. A page that is longer than `rows` scrolls all the same,
so it is full with the rows it has, and a short lane has room down to there. Only **fit** and **fill** go by the screen.

Each lane may be as long as the screen less what is over and under it. When a lane is too long it gives rows by the
iPhone's rule, sparing the moved tile. When it has none, all of the page is asked: each lane that is too long gives, and of
parts over each other a free row between them goes first, then the one gives that has the most to spare. In the three
passes of **fit**, each over the whole page.

A lane that was full stays full: when it was as long as it could be and is not any more, it grows. The last lane first, so
a column fills its own hole before the wide tile over it does. A lane that had room under it keeps it.

## Tiles from another page (`join`)

They keep their arrangement: the tiles of each lane they come from are one block, with the rows none of them was on
closed. Each block goes under the lane that a new tile would go to. One wider than 12 goes under everything. On one screen
the others give rows, then the new ones too. When that is not enough, nobody gives any and `scrolls` says so. A page of 12
columns gets tiles of an iPad page turned to 12 columns first (`../columns`).

## What holds for every page and every move

`test/pad-moves.test.ts` rolls 18,000 moves on made up pages. The app's test should check the same: what `../moves` says
of any page, with the page's columns for 12, and that no tile moved in a lane beside the ones the move is about.
