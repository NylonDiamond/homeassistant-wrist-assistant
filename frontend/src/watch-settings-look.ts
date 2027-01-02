// How the Watch settings page draws each setting: the icon beside its
// title, and for a choice drawn as tiles, each tile's icon or small picture,
// its short name and its detail line.
//
// The catalog (`watch-settings-catalog.json`) is shared with the iPhone app,
// whose test checks it against the Swift types, so nothing about looks goes
// in there. This map is the panel's own, keyed by setting key and option
// value, and its test fails when a catalog setting or one of its choices has
// no entry here, or when an entry names a setting or choice the catalog no
// longer has.
//
// The icons are SF Symbols, the names the iPhone app's Watch behavior screens
// use (`WatchBehavior*SettingsView.swift` and `behaviorOptionIcon` in
// `WatchBehaviorSettingsComponents.swift`), and every one is in the symbol
// file the panel ships. The detail lines are the app's `optionDetails`.
// Where the app draws no icon for a row, one is chosen here in the same
// spirit; those are marked "panel's own".

import { type SVGTemplateResult, html, svg } from "lit";
import type { DemoKind } from "./watch-settings-demo.js";
import type { CatalogSetting, SettingOption } from "./watch-settings.js";

/** A choice drawn as a small picture of what it does instead of an icon. */
export type PreviewKind =
  | "indicatorStyle"
  | "indicatorPosition"
  | "indicatorSize"
  | "indicatorBrightness"
  | "popupMaterial";

export interface OptionLook {
  /** The SF Symbol on the choice's tile, and its mark wherever else it is
   * named. */
  icon: string;
  /** The tile's name, where the catalog's label says more than a tile has
   * room for ("Short" for "Short (150 ms)"). The catalog's label otherwise. */
  name?: string;
  /** The small mono line under the name, as the app prints it. */
  detail?: string;
}

export interface SettingLook {
  /** The SF Symbol beside the setting's title. */
  icon: string;
  /** Draw each choice as this kind of picture instead of its icon. */
  preview?: PreviewKind;
  /** Show the hand movement as a moving picture (`watch-settings-demo.ts`):
   * on each tile for a choice drawn as tiles, beside the menu otherwise. */
  demo?: DemoKind;
  /** One entry per catalog choice of an enum or domains setting. */
  options?: Readonly<Record<string, OptionLook>>;
  /** One entry per gesture of the wrist twists' row, the icon of its row. */
  gestures?: Readonly<Record<string, OptionLook>>;
}

/** The most choices drawn as tiles. A longer list stays a dropdown. */
export const MAX_TILES = 5;

/** Every option of a setting wearing the same icon, as the app draws a
 * picker whose options it gives no icons of their own. */
function same(icon: string, values: readonly string[], details: Readonly<Record<string, string>> = {}): Record<string, OptionLook> {
  return Object.fromEntries(values.map((v) => [v, details[v] === undefined ? { icon } : { icon, detail: details[v] }]));
}

/** The double-tap and pull-down actions' icons, the app's own menus'. */
const ACTION_ICONS: Readonly<Record<string, string>> = {
  "Disabled": "xmark.circle",
  "Toggle Aimed Entity (Point Control)": "safari.fill",
  "Point Control": "safari.fill",
  "Switch Instance": "rectangle.2.swap", // the watch's own Switch Instance quick action
  "Room Jump": "location.fill",
  "Activate Scene": "theatermasks",
  "Run Script": "scroll.fill",
  "Refresh": "arrow.clockwise",
  "Next Page": "arrow.right",
  "Previous Page": "arrow.left",
  "Toggle First Tile": "power",
  "Pull Menu": "ellipsis.rectangle",
};

function actions(values: readonly string[]): Record<string, OptionLook> {
  return Object.fromEntries(values.map((v) => [v, { icon: ACTION_ICONS[v] ?? "questionmark.circle" }]));
}

/** A camera polling rate's speed, slowest last, as the app's rate pickers. */
const RATE_ICONS: Record<string, OptionLook> = {
  "0.5s": { icon: "hare.fill" },
  "1s": { icon: "bolt.fill" },
  "2s": { icon: "timer" },
  "3s": { icon: "clock" },
  "5s": { icon: "tortoise.fill" },
};

/** An edge swipe's sensitivity, as the app's "Edge Swipe" and "Swipe Next
 * Camera" pickers. */
const SWIPE_ICONS: Record<string, OptionLook> = {
  "Off": { icon: "xmark.circle" },
  "Low": { icon: "hare.fill" },
  "Medium": { icon: "bolt.fill" },
  "High": { icon: "flame.fill" },
};

/** The page edge swipe has one level more. Max has no icon of its own in the
 * app and takes the row's there. */
const PAGE_SWIPE_ICONS: Record<string, OptionLook> = { ...SWIPE_ICONS, "Max": { icon: "hand.draw.fill" } };

export const WATCH_SETTING_LOOK: Readonly<Record<string, SettingLook>> = {
  // ── connection ──
  serverMode: {
    icon: "network", // panel's own
    options: {
      "Auto": { icon: "sparkles" },
      "Local": { icon: "house.fill" },
      "Remote": { icon: "globe" },
    },
  },
  deltaTimeout: { icon: "timer", options: same("timer", ["25s", "35s", "45s", "55s"]) },

  // ── gestures and controls ──
  longPressDuration: {
    icon: "hand.tap.fill",
    demo: "holdTime",
    options: {
      "Super Fast": { icon: "bolt.fill", name: "Very short", detail: "75ms" },
      "Short": { icon: "hare.fill", name: "Short", detail: "150ms" },
      "Normal": { icon: "clock", name: "Normal", detail: "200ms" },
      "Long": { icon: "tortoise.fill", name: "Long", detail: "300ms" },
      "Extra Long": { icon: "hand.tap.fill", name: "Very long", detail: "1s" },
    },
  },
  entityRadialVerticalQuickRadialGestureEnabled: { icon: "arrow.up.and.down.and.arrow.left.and.right" },
  entityRadialVerticalQuickRadialGestureTrigger: {
    icon: "hand.draw",
    demo: "quickGesture",
    options: same("hand.draw", ["Up/Down x2", "Swipe Up/Down", "Clockwise"], {
      "Up/Down x2": "Up, down, up, down",
      "Swipe Up/Down": "Past the middle and back",
      "Clockwise": "Around the middle",
    }),
  },
  entityRadialVerticalQuickRadialGestureSpeed: {
    icon: "arrow.up.arrow.down",
    options: same("arrow.up.arrow.down", ["Fast", "Normal", "Slow", "Very Slow"], {
      "Fast": "0.35s",
      "Normal": "0.45s",
      "Slow": "0.60s",
      "Very Slow": "0.80s",
    }),
  },
  topSectionDoubleTapAction: {
    icon: "hand.tap", // panel's own
    demo: "doubleTap",
    options: actions([
      "Disabled", "Toggle Aimed Entity (Point Control)", "Room Jump", "Activate Scene", "Run Script",
      "Refresh", "Next Page", "Previous Page", "Toggle First Tile", "Switch Instance",
    ]),
  },
  topSectionDoubleTapSceneTargetId: { icon: "theatermasks" },
  topSectionDoubleTapScriptTargetId: { icon: "scroll.fill" },
  handGestureAction: {
    icon: "hand.pinch.fill", // panel's own
    demo: "doublePinch",
    options: actions([
      "Disabled", "Point Control", "Activate Scene", "Run Script", "Next Page", "Previous Page",
      "Room Jump", "Toggle First Tile", "Refresh", "Switch Instance",
    ]),
  },
  handGestureSceneTargetId: { icon: "theatermasks" },
  handGestureScriptTargetId: { icon: "scroll.fill" },
  pointControlShowHUD: { icon: "safari.fill" }, // panel's own
  sliderCrownSensitivity: {
    icon: "digitalcrown.horizontal.arrow.counterclockwise",
    options: {
      "Precise": { icon: "tortoise.fill" },
      "Normal": { icon: "clock" },
      "Fast": { icon: "hare.fill" },
    },
  },
  dismissControlsOnClose: { icon: "rectangle.stack.badge.minus" },
  showControlEntityName: { icon: "textformat" },
  automationTriggerSkipConditions: { icon: "bolt.badge.automatic.fill" },
  showPendingAnimation: { icon: "hourglass.circle.fill", demo: "bounce" },
  // The phone's Per Domain screen drew each domain's entity icon; these are
  // the panel's own, one per domain.
  pendingAnimationDisabledDomains: {
    icon: "checklist", // panel's own
    options: {
      "light": { icon: "lightbulb.fill" },
      "switch": { icon: "switch.2" },
      "lock": { icon: "lock.fill" },
      "cover": { icon: "blinds.vertical.closed" },
      "valve": { icon: "spigot.fill" },
      "climate": { icon: "thermometer.medium" },
      "fan": { icon: "fan.fill" },
      "media_player": { icon: "play.rectangle.fill" },
      "vacuum": { icon: "circle.circle.fill" },
      "timer": { icon: "timer" },
      "input_boolean": { icon: "togglepower" },
      "input_number": { icon: "number" },
      "input_select": { icon: "list.bullet" },
      "automation": { icon: "gearshape.2.fill" },
      "alarm_control_panel": { icon: "lock.shield.fill" },
    },
  },

  // ── navigation ──
  phonePageLook: {
    icon: "apps.iphone", // panel's own; the iPhone's own row
    options: {
      "iphone": { icon: "iphone" },
      "watch": { icon: "applewatch" },
    },
  },
  pageTransitionStyle: {
    icon: "rectangle.2.swap", // panel's own; the app's Default choice
    demo: "pageTransition",
    options: {
      "Default": { icon: "rectangle.2.swap" },
      "Slide": { icon: "arrow.left.arrow.right" },
      "Fade": { icon: "circle.lefthalf.filled" },
      "None": { icon: "hare.fill" },
    },
  },
  pageTitleMode: {
    icon: "textformat", // panel's own; the app's PageTitleMode icons
    options: {
      "Off": { icon: "eye.slash" },
      "On": { icon: "textformat" },
      "Auto": { icon: "hourglass" }, // the app's clock.arrow.2.circlepath is not in the panel's symbols
    },
  },
  showPageIndicator: { icon: "circle.grid.2x1.fill" },
  pageIndicatorStyle: {
    icon: "circle.grid.2x1", // panel's own
    preview: "indicatorStyle",
    options: same("circle.grid.2x1", ["Lines", "Dots", "Dash"]),
  },
  pageIndicatorOpacity: { icon: "sun.max.fill", preview: "indicatorBrightness", options: same("sun.max.fill", ["Subtle", "Medium", "Bright"]) },
  pageIndicatorPosition: { icon: "arrow.up.and.down", preview: "indicatorPosition", options: same("arrow.up.and.down", ["Bottom", "Top"]) },
  pageIndicatorSize: {
    icon: "arrow.up.left.and.arrow.down.right",
    preview: "indicatorSize",
    options: same("arrow.up.left.and.arrow.down.right", ["Small", "Medium", "Large"]),
  },
  pageIndicatorColorHex: { icon: "paintpalette.fill" }, // panel's own
  pullDownAction: {
    icon: "arrow.down.circle.fill",
    demo: "pullDown",
    options: actions(["Disabled", "Refresh", "Next Page", "Previous Page", "Room Jump", "Activate Scene", "Run Script", "Toggle First Tile", "Pull Menu"]),
  },
  pullDownSceneTargetId: { icon: "theatermasks" },
  pullDownScriptTargetId: { icon: "scroll.fill" },
  wrapPages: { icon: "arrow.trianglehead.2.counterclockwise.rotate.90" },
  bottomEdgePageSwipeSensitivity: { icon: "hand.draw.fill", demo: "pageSwipe", options: PAGE_SWIPE_ICONS },
  popupBackgroundMaterial: {
    icon: "rectangle.on.rectangle",
    preview: "popupMaterial",
    options: {
      "Ultra Thin": { icon: "rectangle.on.rectangle", name: "Ultra thin", detail: "Most see-through" },
      "Thin": { icon: "rectangle.on.rectangle", name: "Thin", detail: "See-through" },
      "Regular": { icon: "rectangle.on.rectangle", name: "Regular", detail: "Balanced" },
      "Thick": { icon: "rectangle.on.rectangle", name: "Thick", detail: "More solid" },
      "Ultra Thick": { icon: "rectangle.on.rectangle", name: "Ultra thick", detail: "Most solid" },
    },
  },

  // ── camera ──
  cameraStreamMode: {
    icon: "video", // panel's own
    options: {
      "Auto": { icon: "video.fill" },
      "Polling": { icon: "photo" },
    },
  },
  cameraRefreshRate: { icon: "timer", options: RATE_ICONS },
  cameraHDRefreshRate: { icon: "timer", options: RATE_ICONS },
  cameraRefreshOnOpen: { icon: "arrow.clockwise" },
  cameraRefreshOnOpenDebounce: { icon: "timer", options: same("timer", ["5s", "10s", "30s", "60s"]) },
  cameraRefreshOnPageOpenDelay: { icon: "hourglass", options: same("hourglass", ["Off", "250ms", "500ms", "1s"]) },
  cameraShowLoadingDots: { icon: "ellipsis" },
  cameraSwipeSensitivity: { icon: "hand.draw.fill", demo: "cameraSwipe", options: SWIPE_ICONS },
  cameraSwipeWrap: { icon: "arrow.trianglehead.2.counterclockwise.rotate.90" },

  // ── on the wall, an iPad's own ──
  wallMode: { icon: "ipad.landscape" },
  wallReturnAfter: { icon: "arrow.uturn.backward", options: same("clock", ["30s", "1m", "2m", "5m", "10m"]) },
  wallShowCalendar: { icon: "calendar" },
  wallShowPeople: { icon: "person.2.fill" },
  wallShowDoors: { icon: "door.left.hand.open" },
  wallShowNeeds: { icon: "exclamationmark.bubble.fill" },
  wallPhotos: {
    icon: "photo.on.rectangle.angled",
    options: {
      "Off": { icon: "xmark.circle" },
      "iPad": { icon: "ipad.landscape" },
      "Home": { icon: "house.fill" },
    },
  },
  wallPhotoFolder: { icon: "folder.fill" },
  wallPhotoEvery: { icon: "timer", options: same("timer", ["30s", "1m", "5m", "15m", "1h"]) },
  wallFromHome: { icon: "house.fill" },
  wallDoorbell: { icon: "bell.fill" },
  wallNight: {
    icon: "moon.fill",
    options: {
      "Off": { icon: "xmark.circle" },
      "Hours": { icon: "clock" },
      "Sun": { icon: "sunset.fill" },
    },
  },
  wallNightFrom: { icon: "moon.fill" },
  wallNightTo: { icon: "sunrise.fill" },
  wallNightBrightness: { icon: "sun.min.fill" },
  wallMotionEntityId: { icon: "figure.walk.motion" },
  wallMotionAway: { icon: "timer", options: same("timer", ["2m", "5m", "10m", "30m"]) },

  // ── wrist motions ── the phone's Motion Gestures screen
  motionGestureSensitivity: {
    icon: "figure.walk.motion",
    options: {
      "Off": { icon: "xmark.circle" },
      "Low": { icon: "tortoise.fill", detail: "Level 4" },
      "Medium": { icon: "dial.low.fill", detail: "Level 6" },
      "High": { icon: "hare.fill", detail: "Level 8" },
    },
  },
  motionGestureSensitivityLevel: { icon: "dial.low.fill" },
  motionGestureActionsJSON: {
    icon: "figure.walk.motion",
    demo: "twist",
    gestures: {
      "Twist Clockwise": { icon: "arrow.clockwise" },
      "Twist Counter-Clockwise": { icon: "arrow.counterclockwise" },
    },
  },
};

/** Whether an enum setting draws its choices as tiles: up to `MAX_TILES` of
 * them in the catalog. Counted on the catalog's own list, so a stored value
 * from another app version, shown as one more tile, never turns the row into
 * a dropdown. */
export function usesTiles(setting: CatalogSetting): boolean {
  return setting.type === "enum" && (setting.options?.length ?? 0) > 0 && setting.options!.length <= MAX_TILES;
}

/** The SF Symbol beside a setting's title. */
export function settingIcon(setting: CatalogSetting): string {
  return WATCH_SETTING_LOOK[setting.key]?.icon ?? "questionmark.circle";
}

/** One tile, as the view draws it. */
export interface TileChoice {
  value: string;
  name: string;
  detail?: string;
  /** The SF Symbol, unless `demo` or `preview` is drawn instead. */
  icon: string;
  demo?: DemoKind;
  preview?: PreviewKind;
  /** The catalog's full label, for the tooltip, when the name shortens it. */
  title?: string;
  on: boolean;
}

/**
 * The tiles of an enum setting, in the catalog's order. `options` is what
 * `optionsFor` gives, so a stored value the catalog does not list is one more
 * tile, named as it is stored and marked with the row's icon.
 */
export function tileChoices(setting: CatalogSetting, options: readonly SettingOption[], value: string): TileChoice[] {
  const look = WATCH_SETTING_LOOK[setting.key];
  return options.map((o) => {
    const own = look?.options?.[o.value];
    const name = own?.name ?? o.label;
    const known = own !== undefined;
    return {
      value: o.value,
      name,
      ...(own?.detail === undefined ? {} : { detail: own.detail }),
      icon: own?.icon ?? look?.icon ?? "questionmark.circle",
      ...(known && look?.demo !== undefined ? { demo: look.demo } : {}),
      ...(known && look?.preview !== undefined ? { preview: look.preview } : {}),
      ...(name === o.label ? {} : { title: o.label }),
      on: o.value === value,
    };
  });
}

/**
 * The tiles of a domains setting, in the catalog's order, each lit while its
 * domain is not in `skipped`. A skipped domain the catalog does not list is
 * one more tile, unlit, named as it is stored and marked with the row's icon.
 */
export function domainTiles(setting: CatalogSetting, skipped: readonly string[]): TileChoice[] {
  const look = WATCH_SETTING_LOOK[setting.key];
  const options = setting.options ?? [];
  const extra = skipped.filter((d) => !options.some((o) => o.value === d)).map((d) => ({ value: d, label: d }));
  return [...options, ...extra].map((o) => ({
    value: o.value,
    name: o.label,
    icon: look?.options?.[o.value]?.icon ?? look?.icon ?? "questionmark.circle",
    on: !skipped.includes(o.value),
  }));
}

/** The SF Symbol beside one gesture of the wrist twists' row. */
export function gestureIcon(setting: CatalogSetting, gesture: string): string {
  return WATCH_SETTING_LOOK[setting.key]?.gestures?.[gesture]?.icon ?? settingIcon(setting);
}

// ── the small pictures ───────────────────────────────────────────────────
//
// Each is a 36 by 20 box drawn in `currentColor`, so a tile's own color (muted
// at rest, ink when picked) carries into it and the light skin needs nothing
// of its own. The popup picture's front card is filled with the tile's own
// background (`--ws-tile-bg`, which the tile sets), so a thicker material
// hides more of what is behind it.

/** The page dots' brightness, the watch's `PageIndicatorOpacity`. */
const BRIGHTNESS: Readonly<Record<string, { on: number; off: number }>> = {
  Subtle: { on: 0.5, off: 0.15 },
  Medium: { on: 0.7, off: 0.2 },
  Bright: { on: 0.9, off: 0.3 },
};

/** The page dots' scale, the watch's `PageIndicatorSize`. */
const SCALE: Readonly<Record<string, number>> = { Small: 0.75, Medium: 1, Large: 1.35 };

/** How much of what is behind a popup each material hides. */
const MATERIAL: Readonly<Record<string, number>> = {
  "Ultra Thin": 0.2,
  "Thin": 0.4,
  "Regular": 0.6,
  "Thick": 0.8,
  "Ultra Thick": 0.95,
};

/** Three page dots across the middle, the second one the current page. */
function dots(cx: number, cy: number, r: number, gap: number, on: number, off: number): SVGTemplateResult {
  return svg`${[-1, 0, 1].map((i) => svg`<circle cx=${cx + i * gap} cy=${cy} r=${i === 0 ? r * 1.15 : r}
    fill="currentColor" fill-opacity=${i === 0 ? on : off} />`)}`;
}

function previewShape(kind: PreviewKind, value: string): SVGTemplateResult {
  switch (kind) {
    case "indicatorStyle":
      if (value === "Lines") {
        return svg`${[0, 1, 2].map((i) => svg`<rect x=${4 + i * 10} y="8.75" width="8" height="2.5" rx="1.25"
          fill="currentColor" fill-opacity=${i === 1 ? 0.95 : 0.35} />`)}`;
      }
      if (value === "Dash") {
        return svg`<rect x="4" y="8.75" width="28" height="2.5" rx="1.25" fill="currentColor" fill-opacity="0.25" />
          <rect x="13.33" y="8.75" width="9.33" height="2.5" rx="1.25" fill="currentColor" />`;
      }
      return dots(18, 10, 2.3, 6.8, 0.95, 0.35);
    case "indicatorPosition": {
      const y = value === "Top" ? 4.6 : 15.4;
      return svg`<rect x="10.5" y="0.75" width="15" height="18.5" rx="4.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.7" />
        <rect x="14" y="8.5" width="8" height="3" rx="1" fill="currentColor" fill-opacity="0.25" />
        ${dots(18, y, 0.9, 2.8, 1, 0.4)}`;
    }
    case "indicatorSize": {
      const s = SCALE[value] ?? 1;
      return dots(18, 10, 2.3 * s, 6.8 * s, 0.95, 0.35);
    }
    case "indicatorBrightness": {
      const b = BRIGHTNESS[value] ?? BRIGHTNESS.Subtle!;
      return dots(18, 10, 2.5, 7.2, b.on, b.off);
    }
    case "popupMaterial": {
      const hide = MATERIAL[value] ?? 0.6;
      return svg`<circle cx="11" cy="9" r="6" fill="currentColor" />
        <rect x="16" y="11" width="14" height="6" rx="2" fill="currentColor" fill-opacity="0.6" />
        <rect x="8.5" y="4.5" width="21" height="13" rx="3" style="fill: var(--ws-tile-bg)" fill-opacity=${hide}
          stroke="currentColor" stroke-width="1" stroke-opacity="0.6" />`;
    }
  }
}

/** One choice's picture, sized by the tile's glyph box. */
export function optionPreview(kind: PreviewKind, value: string) {
  return html`<svg class="ws-pv" viewBox="0 0 36 20" width="36" height="20" aria-hidden="true">${previewShape(kind, value)}</svg>`;
}
