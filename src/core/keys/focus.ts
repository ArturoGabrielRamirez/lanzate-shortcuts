// Focus rules, duck-typed so the core needs no DOM types. Pure: reads the event and its elements only.
import { NON_TEXT_INPUT_TYPES } from "./constants/non-text-input-types";
import type { FocusElement } from "./types/focus-element";
import type { ShortcutKeyEvent } from "./types/shortcut-key-event";

function isElement(value: unknown): value is FocusElement {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as FocusElement).nodeType === 1 &&
    typeof (value as FocusElement).tagName === "string"
  );
}

/** The real origin of the event: first of the composed path (through shadow DOM), else `event.target`. */
function getTargetElement(event: ShortcutKeyEvent): FocusElement | undefined {
  const first = event.composedPath?.()[0];
  if (isElement(first)) return first;
  return isElement(event.target) ? event.target : undefined;
}

function tagOf(element: FocusElement): string {
  return String(element.tagName).toLowerCase();
}

function isTextLikeControl(element: FocusElement): boolean {
  const tag = tagOf(element);
  if (tag === "textarea" || tag === "select") return true;
  if (tag !== "input") return false;
  const type = typeof element.type === "string" ? element.type.toLowerCase() : "";
  return !NON_TEXT_INPUT_TYPES.has(type);
}

/** `true` / `false` when this element decides contenteditable by itself, `undefined` when it does not. */
function ownContentEditable(element: FocusElement): boolean | undefined {
  if (element.isContentEditable === true) return true;
  const attribute = element.getAttribute?.("contenteditable");
  if (attribute === null || attribute === undefined) return undefined;
  return attribute.toLowerCase() !== "false";
}

function isInsideContentEditable(start: FocusElement): boolean {
  let current: unknown = start;
  while (isElement(current)) {
    const own = ownContentEditable(current);
    if (own !== undefined) return own;
    current = current.parentElement;
  }
  return false;
}

/** True when the event comes from a text-like field or an editable region. A non-element target never is. */
export function isEditableTarget(event: ShortcutKeyEvent): boolean {
  const element = getTargetElement(event);
  if (element === undefined) return false;
  return isTextLikeControl(element) || isInsideContentEditable(element);
}

/**
 * True when the event target is inside an element matching one of `selectors`. A selector that throws (syntax
 * error) is reported through `onInvalid` and ignored.
 */
export function isInsideSelector(
  event: ShortcutKeyEvent,
  selectors: readonly string[],
  onInvalid: (selector: string, error: unknown) => void,
): boolean {
  const element = getTargetElement(event);
  if (element?.closest === undefined) return false;
  for (const selector of selectors) {
    try {
      const match = element.closest(selector);
      if (match !== null && match !== undefined) return true;
    } catch (error) {
      onInvalid(selector, error);
    }
  }
  return false;
}
