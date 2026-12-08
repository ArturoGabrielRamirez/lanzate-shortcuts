import type { ReactNode } from "react";
import type { HintContent } from "./hint-content";
import type { HintHideBelow } from "./hint-hide-below";
import type { HintSize } from "./hint-size";
import type { HintVariant } from "./hint-variant";
import type { WithShortcutAppearance } from "./with-shortcut-appearance";
import type { WithShortcutPlacement } from "./with-shortcut-placement";

/**
 * With `placement="end"` (default) there is no wrapper, so no rest props and no ref of its own: the ref of the child
 * stays on the child. With a corner placement the child and the badge share one positioned wrapper span.
 */
export interface WithShortcutProps {
  /** Key string as in `useShortcut`, for example `"mod+k"`. An invalid string throws (error boundary). */
  keys: string;
  /** Text shown before the keys when `content` is `"label-and-keys"`. Only for `placement="end"` and `appearance="hint"`. */
  label?: string | undefined;
  /** The element the hint describes. Rendered first and unchanged apart from `aria-keyshortcuts` and `aria-describedby`. */
  children: ReactNode;
  /** Default `"end"`. Corner placements always render the single-key badge: `appearance` and `content` are ignored. */
  placement?: WithShortcutPlacement | undefined;
  /** Corner placements only: class for the wrapper span. Ignored for `"end"`. */
  wrapperClassName?: string | undefined;
  /** Default `"hint"`. Only for `placement="end"`; corners always use the badge. */
  appearance?: WithShortcutAppearance | undefined;
  /** Default `"keys"`. Only for `placement="end"` and `appearance="hint"`. */
  content?: HintContent | undefined;
  /** Default `"md"`. */
  size?: HintSize | undefined;
  /** Default `"solid"`. */
  variant?: HintVariant | undefined;
  /** Default `true`. `false` removes the hint and the injected attributes. */
  visible?: boolean | undefined;
  /**
   * Default `true`: while the hint is rendered and the child is a single React element that forwards props, put
   * `aria-keyshortcuts` and `aria-describedby` (appended to any existing value) on it. `false` skips both.
   */
  ariaKeyShortcuts?: boolean | undefined;
  /** Default `"touch"`: the hint hides on devices with no keyboard to press the keys. */
  hideBelow?: HintHideBelow | undefined;
}
