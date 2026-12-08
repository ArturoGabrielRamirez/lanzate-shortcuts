import { cloneElement, Fragment, isValidElement } from "react";
import type { ReactElement } from "react";
import { appendId } from "../shared/append-id";

/**
 * Puts `aria-describedby` (the tooltip id, appended to any existing value) and, when `ariaShortcuts` is given,
 * `aria-keyshortcuts` (never overwritten) on a single React element. Anything else (text, a Fragment) is returned as
 * is. `key` and `ref` are kept by `cloneElement`. A custom component that does not forward unknown props to its root
 * drops both attributes.
 */
export function addTooltipAria(
  child: ReactElement,
  tooltipId: string,
  ariaShortcuts: string | null,
): ReactElement {
  if (!isValidElement<Record<string, unknown>>(child) || child.type === Fragment) return child;
  const props = child.props;
  return cloneElement(child, {
    "aria-describedby": appendId(props["aria-describedby"], tooltipId),
    ...(ariaShortcuts !== null
      ? { "aria-keyshortcuts": props["aria-keyshortcuts"] ?? ariaShortcuts }
      : {}),
  });
}
