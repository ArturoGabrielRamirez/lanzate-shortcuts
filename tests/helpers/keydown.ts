/** Dispatches a real, bubbling, cancelable `keydown` on `target` (the body by default) and returns it. */
export function keydown(
  init: KeyboardEventInit = {},
  target: EventTarget = document.body,
): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}
