import type { KeyEventInit } from "./types/key-event-init";
import type { TestKeyEvent } from "./types/test-key-event";
import { createKeyEvent } from "./key-event";

/** A key press of a single letter on a QWERTY layout (`key "k"` has `code "KeyK"`). Extra fields override. */
export function press(letter: string, init: KeyEventInit = {}): TestKeyEvent {
  return createKeyEvent({ key: letter, code: `Key${letter.toUpperCase()}`, ...init });
}
