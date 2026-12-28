// Where the look's pictures are: `look/` beside the bundle, copied there by
// build.mjs out of `look/files`, each asked for with a hash of its content so
// a browser never keeps an old one.

/** Each file's hash, from build.mjs; absent in tests and in the harness. */
declare const __WA_LOOK_FILES__: Readonly<Record<string, string>> | undefined;

/** The address of one of the look's files, from the furniture folder's
 * (`homeMapFurnitureBase`), which it sits beside. */
export function lookFile(furnitureBase: string, file: string): string {
  const hash = typeof __WA_LOOK_FILES__ === "undefined" ? undefined : __WA_LOOK_FILES__[file];
  return new URL(`../look/${file}${hash === undefined ? "" : `?v=${hash}`}`, furnitureBase).href;
}
