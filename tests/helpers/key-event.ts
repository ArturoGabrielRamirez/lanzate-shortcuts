import type { KeyEventInit } from "./types/key-event-init";
import type { TestKeyEvent } from "./types/test-key-event";

/** A plain object that satisfies `ShortcutKeyEvent`. Needs no DOM, so core tests run the way they would on a server. */
export function createKeyEvent(init: KeyEventInit = {}): TestKeyEvent {
  let calls = 0;
  const event: Record<string, unknown> = {
    key: init.key ?? "a",
    code: init.code ?? "KeyA",
    ctrlKey: init.ctrlKey ?? false,
    altKey: init.altKey ?? false,
    shiftKey: init.shiftKey ?? false,
    metaKey: init.metaKey ?? false,
    repeat: init.repeat ?? false,
    isComposing: init.isComposing ?? false,
    defaultPrevented: init.defaultPrevented ?? false,
    target: init.target ?? null,
    getModifierState: (name: string) => name === "AltGraph" && init.altGraph === true,
    preventDefault: () => {
      calls += 1;
    },
  };
  if (init.keyCode !== undefined) event["keyCode"] = init.keyCode;
  if (init.composedPath !== undefined) event["composedPath"] = init.composedPath;
  Object.defineProperty(event, "preventDefaultCalls", { get: () => calls });
  return event as unknown as TestKeyEvent;
}
