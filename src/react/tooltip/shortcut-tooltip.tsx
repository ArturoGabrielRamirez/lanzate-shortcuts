import { useId, useMemo } from "react";
import type { ReactElement } from "react";
import { getAriaKeyShortcuts } from "../../core/keys/format-keys";
import { ShortcutHint } from "../hint/shortcut-hint";
import { joinClassNames } from "../shared/join-class-names";
import { usePlatform } from "../use-platform";
import { addTooltipAria } from "./add-tooltip-aria";
import {
  DEFAULT_TOOLTIP_DELAY,
  DEFAULT_TOOLTIP_PLACEMENT,
  DEFAULT_TOOLTIP_SIZE,
} from "./constants/tooltip-defaults";
import type { ShortcutTooltipProps } from "./types/shortcut-tooltip-props";
import { useTooltipState } from "./use-tooltip-state";

/**
 * A hover and keyboard-focus tooltip with a title and an optional shortcut. It is independent of the hint mode: it
 * never reads it, so it shows in `bar`, `inline` and `disabled` alike. An app that does not want it does not render it.
 *
 * The tree is always the same, closed or open: a positioned wrapper span, the child first, then the content with the
 * native `hidden` attribute while closed (so `aria-describedby` never dangles and the server markup equals the first
 * client render). The content is a descendant of the wrapper, so it stays open while the pointer is over it.
 *
 * Limits: placement is pure CSS (`top` or `bottom`). There is no collision handling or flip, so near a viewport edge or
 * inside an ancestor with `overflow: hidden` it can overflow or be clipped, and there is no portal. If your app already
 * has a full tooltip, put a standalone `ShortcutHint` inside its content instead.
 *
 * A single React element child gets `aria-describedby` and, with `keys`, `aria-keyshortcuts`. A custom component must
 * forward those props to its root to receive them. Touch pointers are ignored: a tap does not open it.
 */
export function ShortcutTooltip({
  label,
  keys,
  children,
  placement = DEFAULT_TOOLTIP_PLACEMENT,
  delay = DEFAULT_TOOLTIP_DELAY,
  size = DEFAULT_TOOLTIP_SIZE,
  className,
}: ShortcutTooltipProps): ReactElement {
  const id = useId();
  const platform = usePlatform();
  const shortcut = keys !== undefined && keys !== "" ? keys : null;
  const ariaShortcuts = useMemo(
    () => (shortcut !== null ? getAriaKeyShortcuts(shortcut, { platform }) : null),
    [shortcut, platform],
  );
  const { open, handlers } = useTooltipState(delay);

  return (
    <span
      {...handlers}
      data-slot="tooltip"
      data-placement={placement}
      data-state={open ? "open" : "closed"}
      data-size={size}
      className={joinClassNames("ls-tooltip", size === "sm" && "ls-tooltip--sm", className)}
    >
      {addTooltipAria(children, id, ariaShortcuts)}
      <span
        id={id}
        role="tooltip"
        data-slot="tooltip-content"
        data-placement={placement}
        hidden={!open}
        className="ls-tooltip__content"
      >
        <span data-slot="tooltip-label" className="ls-tooltip__label">
          {label}
        </span>
        {shortcut !== null ? (
          <ShortcutHint
            keys={shortcut}
            content="keys"
            size={size}
            hideBelow="never"
            className="ls-tooltip__hint"
          />
        ) : null}
      </span>
    </span>
  );
}
