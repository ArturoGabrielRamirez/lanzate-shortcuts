import type { ComponentPropsWithoutRef, ReactNode } from "react";
import type { HintHideBelow } from "../../hint/types/hint-hide-below";
import type { HintSize } from "../../hint/types/hint-size";
import type { ShortcutBarLayout } from "./shortcut-bar-layout";
import type { ShortcutBarPosition } from "./shortcut-bar-position";
import type { ShortcutBarTone } from "./shortcut-bar-tone";

export interface ShortcutBarProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Muted heading on the left. Plain content from the app, no default. Omitted: no heading and no divider. */
  label?: ReactNode;
  /** Only entries whose scope is in this list. Default: every active shortcut. */
  scopes?: readonly string[] | undefined;
  /** Default `"bottom"`. */
  position?: ShortcutBarPosition | undefined;
  /** Default `"inline"`. */
  layout?: ShortcutBarLayout | undefined;
  /** Default `"md"`. Also the size of the key caps. */
  size?: HintSize | undefined;
  /** Default `"subtle"` (dimmed look); `"normal"` uses the full muted color, which meets 4.5:1. */
  tone?: ShortcutBarTone | undefined;
  /** Default `"touch"`: a touch device has no physical keyboard to hint at. */
  hideBelow?: HintHideBelow | undefined;
}
