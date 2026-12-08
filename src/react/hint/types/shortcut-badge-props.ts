import type { ComponentPropsWithoutRef } from "react";
import type { HintHideBelow } from "./hint-hide-below";
import type { HintSize } from "./hint-size";
import type { HintVariant } from "./hint-variant";

/**
 * Compact square marker with only the main key (`K` for `mod+k`). The root carries an accessible name with the full
 * combination (`Ctrl + K`). A caller `aria-label`, `aria-labelledby` or `title` wins.
 */
export interface ShortcutBadgeProps extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** Key string as in `useShortcut`, for example `"mod+k"`. An invalid string throws (error boundary). */
  keys: string;
  /** Default `"md"`. */
  size?: HintSize | undefined;
  /** Default `"solid"`. */
  variant?: HintVariant | undefined;
  /** Default `"never"`: someone who places a badge by hand wants to see it. */
  hideBelow?: HintHideBelow | undefined;
}
