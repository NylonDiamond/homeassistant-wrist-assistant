// The colors the menus wear on the Menus tab and in the menu editor: each
// kind of menu its own (the section heads on the tab, the kind tag in the
// editor's bar, the rail of kinds), and each of the editor's settings
// sections its own. All are the panel's hue tokens, so both skins read them.
// The teal is a mix of two of them: the panel has no teal of its own.

import type { MenuUnit } from "../library/client.js";
import type { UiIconName } from "../ui-icons.js";

const TEAL = "color-mix(in srgb, var(--wa-hue-green) 55%, var(--wa-hue-blue))";

/** Each menu, and the page switcher that goes with the Anywhere menu. */
export const MENU_KIND_HUE: Readonly<Record<MenuUnit | "switcher", string>> = {
  anywhere: "var(--wa-hue-purple)",
  switcher: "var(--wa-hue-blue)",
  entity: TEAL,
};

/** Each menu's glyph, in its colored square. */
export const MENU_KIND_ICON: Readonly<Record<MenuUnit | "switcher", UiIconName>> = {
  anywhere: "radial",
  switcher: "pages",
  entity: "tap",
};

/** The editor's settings sections. */
export const MENU_FOLD_HUE = {
  look: "var(--wa-hue-pink)",
  motion: "var(--wa-hue-orange)",
  slots: "var(--wa-hue-blue)",
  names: TEAL,
  which: TEAL,
  pages: "var(--wa-hue-blue)",
  name: "var(--wa-hue-grey)",
  what: "var(--wa-hue-blue)",
  where: "var(--wa-hue-pink)",
  voice: "var(--wa-hue-purple)",
  icon: "var(--wa-hue-green)",
  shows: "var(--wa-hue-yellow)",
  page: TEAL,
} as const;
