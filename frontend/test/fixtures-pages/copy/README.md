# A page copied to the other kind of device

Where the tiles of a page go when it is copied from an iPhone to a watch or the other way.
The panel (`laidOut` in `src/watch-pages/copy-to-kind.ts`) and the integration (`_laid_out` in
`library.py`) are the same rule, and both run these cases.

1. Each tile keeps its size, or gets the nearest larger one it needs there to be drawn as what it is.
   A live tile stores no face when it has its entity's own first one. Where only the entity's device
   class could say which that is (a door, a temperature, a TV), it gets the size every first face of
   its kind has room in.
2. It keeps its place. If it then lies on another tile it goes down until it is free. Rows with no
   tile on them close.
3. A page with no live tile is done then. A page with live tiles has no holes: it is taken in bands,
   the parts that no tile reaches across. A band in which no tile grew and none is left out stays as
   it is. In the others:
   - a band that had room left over stays so while every tile keeps its row;
   - else tiles get longer to the end of the band, where that fills it;
   - else the band is laid out anew: the tiles side by side in reading order, as many as a row
     holds, so half tiles stand two in a row. The narrowest get the columns that are left, and all are
     as tall as the tallest.
4. A header and a designer tile never get larger, but a header in a band laid out anew has a row for
   itself. Beside a designer tile a hole can stay.

`cases.json` has one case for each line above, `many.json` rolled ones. A tile's `at` and the places in
`expected` are `[column, row, columns, rows]`. A tile that is not in `expected` is left out.

A rule changes in this order: this page, the TypeScript, a case, then
`WRITE_COPY_CASES=1 npx vitest run test/copy-cases.test.ts` to write what the cases now expect. Read
the difference before you commit it, then change `library.py` until `tests/test_copy_cases.py` holds.

# An iPhone page made to fill an iPad: `pad.json`

Where the tiles go when an iPhone page is copied to an iPad, and on most of the ready-made iPad pages.
Here Home Assistant leads (`pad_fill.py`, which says the rule in words) and the panel has the same
rule for its picture (`src/watch-pages/pad-fill.ts`). `do` is `fill` or `share` (three columns, nothing
grows). `at` and `expected` are `[column, row, columns, rows]`, in the order of `tiles`.

A rule changes in this order: `pad_fill.py`, its test's seeds, then
`WA_UPDATE_FIXTURES=1 pytest tests/test_pad_fill.py` to write what the cases now expect. Read the
difference, look at the pages, then change `pad-fill.ts` until `pad-fill.test.ts` holds.

# An iPad's page copied to an iPhone, and pages joined on an iPad: `narrow.json`, `to_phone.json`, `join.json`

`narrow.json` holds places in 36 columns and the same in 12 (`narrow` in `pad_pages.py` and in
`src/watch-pages/pad-narrow.ts`). `to_phone.json` is what the ready-made iPad pages become on an iPhone, by
the kind of each tile. `join.json` holds whole pages and the iPad page they make beside each other
(`join_pages` in `library.py`, `joinedPadPage` in `src/watch-pages/pad-join.ts`), without the ids, which are
new each time. Home Assistant leads: change it, then
`WA_UPDATE_FIXTURES=1 pytest tests/test_pad_copies.py`, then the panel until `pad-copies.test.ts` holds.
