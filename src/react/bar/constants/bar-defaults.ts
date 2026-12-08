import type { HintHideBelow } from "../../hint/types/hint-hide-below";
import type { HintSize } from "../../hint/types/hint-size";
import type { ShortcutBarLayout } from "../types/shortcut-bar-layout";
import type { ShortcutBarPosition } from "../types/shortcut-bar-position";
import type { ShortcutBarTone } from "../types/shortcut-bar-tone";

export const DEFAULT_BAR_POSITION: ShortcutBarPosition = "bottom";
export const DEFAULT_BAR_LAYOUT: ShortcutBarLayout = "inline";
export const DEFAULT_BAR_TONE: ShortcutBarTone = "subtle";
export const DEFAULT_BAR_SIZE: HintSize = "md";
/** A touch device has no physical keyboard to hint at. */
export const DEFAULT_BAR_HIDE_BELOW: HintHideBelow = "touch";
