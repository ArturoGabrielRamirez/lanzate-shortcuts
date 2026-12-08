import type { HintHideBelow } from "../types/hint-hide-below";
import type { WithShortcutAppearance } from "../types/with-shortcut-appearance";
import type { WithShortcutPlacement } from "../types/with-shortcut-placement";

export const DEFAULT_WITH_SHORTCUT_PLACEMENT: WithShortcutPlacement = "end";
export const DEFAULT_WITH_SHORTCUT_APPEARANCE: WithShortcutAppearance = "hint";
/** A hint the library places by itself hides on touch devices, unlike a hand-placed one. */
export const DEFAULT_WITH_SHORTCUT_HIDE_BELOW: HintHideBelow = "touch";
