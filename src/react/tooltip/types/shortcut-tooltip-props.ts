import type { ReactElement } from "react";
import type { HintSize } from "../../hint/types/hint-size";
import type { ShortcutTooltipPlacement } from "./shortcut-tooltip-placement";

/**
 * A hover and keyboard-focus tooltip for one element. It wraps the child in one positioned span, so it takes no rest
 * props and no ref (only `className` for the wrapper).
 */
export interface ShortcutTooltipProps {
  /** Title text, always shown. Plain text from the app; the library has no built-in language. */
  label: string;
  /**
   * When present, the shortcut is shown next to the label and the child gets `aria-keyshortcuts`. Absent or `""`:
   * label only. An invalid string throws (error boundary), as in `ShortcutHint`.
   */
  keys?: string | undefined;
  /** The element described: one React element that forwards `aria-describedby`, `aria-keyshortcuts` and its other props to its root. */
  children: ReactElement;
  /** Default `"top"`. */
  placement?: ShortcutTooltipPlacement | undefined;
  /** Milliseconds before the tooltip opens on pointer hover. Keyboard focus opens it at once. Default `0`. Closing is immediate. */
  delay?: number | undefined;
  /** Default `"md"`. Also the size of the inner hint. */
  size?: HintSize | undefined;
  /** Class for the wrapper span, appended after `ls-tooltip`. */
  className?: string | undefined;
}
