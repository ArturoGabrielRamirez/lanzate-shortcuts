import type { HintContent } from "../types/hint-content";
import type { HintHideBelow } from "../types/hint-hide-below";
import type { HintSize } from "../types/hint-size";
import type { HintVariant } from "../types/hint-variant";

export const DEFAULT_HINT_CONTENT: HintContent = "keys";
export const DEFAULT_HINT_SIZE: HintSize = "md";
export const DEFAULT_HINT_VARIANT: HintVariant = "solid";
/** The standalone hint always shows unless the caller asks otherwise. */
export const DEFAULT_HINT_HIDE_BELOW: HintHideBelow = "never";
