import type { ComponentPropsWithoutRef } from "react";
import type { HintContent } from "./hint-content";
import type { HintHideBelow } from "./hint-hide-below";
import type { HintSize } from "./hint-size";
import type { HintVariant } from "./hint-variant";

export interface ShortcutHintProps extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** Key string as in `useShortcut`, for example `"mod+k"`. An invalid string throws (error boundary). */
  keys: string;
  /** Text shown before the keys when `content` is `"label-and-keys"`. Plain text; the library has no built-in language. */
  label?: string | undefined;
  /** Default `"keys"`. */
  content?: HintContent | undefined;
  /** Default `"md"`. */
  size?: HintSize | undefined;
  /** Default `"solid"`. */
  variant?: HintVariant | undefined;
  /** Default `"never"`: someone who places a hint by hand wants to see it. */
  hideBelow?: HintHideBelow | undefined;
}
