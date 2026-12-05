import type { HintModeStore } from "../../hint-mode/types/hint-mode-store";
import type { Platform } from "../../keys/types/platform";
import type { ShortcutKeyEvent } from "../../keys/types/shortcut-key-event";
import type { PushScopeOptions } from "./push-scope-options";
import type { ShortcutEntry } from "./shortcut-entry";
import type { ShortcutHandle } from "./shortcut-handle";
import type { ShortcutHandler } from "./shortcut-handler";
import type { ShortcutOptions } from "./shortcut-options";

export interface ShortcutRegistry {
  /** Throws a `ShortcutParseError` for invalid keys, and an `Error` for an empty scope id. */
  register(keys: string, handler: ShortcutHandler, options?: ShortcutOptions): ShortcutHandle;
  /** Pushes a scope on top of the stack. Returns a pop function (idempotent). */
  pushScope(scope: string, options?: PushScopeOptions): () => void;
  /**
   * Scopes that key presses can reach, top first, without duplicates. Ends with GLOBAL_SCOPE unless an exclusive
   * scope cuts the stack (then it ends with that scope).
   */
  getActiveScopes(): readonly string[];
  /** Every registered shortcut, in registration order. Same array instance until something changes. */
  getShortcuts(): readonly ShortcutEntry[];
  /**
   * The shortcuts that can fire right now: enabled, scope reachable, and not shadowed by another entry with the
   * same resolved combination in the same or a higher scope. Ordered top scope first, then highest `order` first.
   * Same array instance until something changes.
   */
  getActiveShortcuts(): readonly ShortcutEntry[];
  /**
   * Fires on register, unregister, effective update and scope push/pop. Not on hint-mode changes. Listeners live in
   * a `Set`, like the hint mode store: subscribing the same function twice is one subscription, and a listener that
   * throws stops the ones after it and the error propagates to the caller that caused the change.
   */
  subscribe(listener: () => void): () => void;
  /**
   * Runs the matching rules for one event. Returns true when a shortcut consumed it (handler ran, or a held
   * key was swallowed). This is the same function the document listener calls.
   */
  dispatch(event: ShortcutKeyEvent): boolean;
  /** Applies `resolveLabel`. `undefined` for unlabeled entries. */
  getLabel(entry: ShortcutEntry): string | undefined;
  getPlatform(): Platform;
  readonly hintMode: HintModeStore;
  /** Unregisters everything, empties the stack, detaches from the document listener. For tests and teardown. */
  dispose(): void;
}
