import { cloneElement, Fragment, isValidElement } from "react";
import type { ReactNode } from "react";

/** Appends `id` to a space-separated id list without repeating it. */
function appendId(existing: unknown, id: string): string {
  if (typeof existing !== "string" || existing.trim() === "") return id;
  return existing.split(/\s+/).includes(id) ? existing : `${existing} ${id}`;
}

/**
 * Puts `aria-keyshortcuts` and `aria-describedby` on a single React element child. Anything else (text, several nodes,
 * a Fragment) is returned as is. An existing `aria-keyshortcuts` is never overwritten; the hint id is appended to an
 * existing `aria-describedby`. `key` and `ref` are kept by `cloneElement`. A custom component that does not forward
 * unknown props to its root simply drops both attributes.
 */
export function addShortcutAria(
  child: ReactNode,
  ariaShortcuts: string,
  hintId: string,
): ReactNode {
  if (!isValidElement<Record<string, unknown>>(child) || child.type === Fragment) return child;
  const props = child.props;
  return cloneElement(child, {
    "aria-keyshortcuts": props["aria-keyshortcuts"] ?? ariaShortcuts,
    "aria-describedby": appendId(props["aria-describedby"], hintId),
  });
}
