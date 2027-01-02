// Photo pages: a page whose `photoPage` is true and that holds one photo you
// can control. Both devices draw the photo over the whole page. The panel
// draws it and can make it a normal page again; the rest is in the app.

import { WATCH_PHOTO_PAGE_KEY, type WatchPage, type WatchPagesDocument, isPhotoWatchPage, watchPageId, watchPagesOf } from "./model.js";

export const WATCH_PHOTO_PAGE_WORDS = {
  kind: "Photo page",
  stage: "A photo page holds only its photo. Move its spots in HouseLit on your iPhone or iPad: Settings, Photos You Can Control.",
  /** What the page is on its kind of device, under More in the page bar. */
  difference: "The whole page is the photo.",
  back: "Make it a page of tiles again. Undo brings the whole photo back.",
} as const;

/** A photo page as a page of tiles, with its photo as a tile. */
export function leavePhotoPage(document: WatchPagesDocument, pageId: string): WatchPagesDocument {
  const page = watchPagesOf(document).find((p) => watchPageId(p).toUpperCase() === pageId.toUpperCase());
  if (page === undefined || !isPhotoWatchPage(page) || !Array.isArray(document.pages)) return document;
  const { [WATCH_PHOTO_PAGE_KEY]: _dropped, ...rest } = page;
  return { ...document, pages: document.pages.map((p) => (p === page ? (rest as WatchPage) : p)) } as WatchPagesDocument;
}
