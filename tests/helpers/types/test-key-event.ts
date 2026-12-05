import type { ShortcutKeyEvent } from "../../../src/core";

export interface TestKeyEvent extends ShortcutKeyEvent {
  /** Number of `preventDefault()` calls. */
  readonly preventDefaultCalls: number;
}
