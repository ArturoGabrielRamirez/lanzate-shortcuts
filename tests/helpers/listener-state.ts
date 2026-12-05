import { getDefaultShortcutRegistry } from "../../src/core";
import type { ListenerState } from "../../src/core/registry/types/listener-state";

const LISTENER_KEY = Symbol.for("lanzate-shortcuts/listener/v1");

/** The process-global shared listener state, or `undefined` while nothing has created it yet. */
export function getListenerState(): ListenerState | undefined {
  return (globalThis as unknown as Record<symbol, ListenerState | undefined>)[LISTENER_KEY];
}

/**
 * Puts the process-global listener back to "nothing attached", so a file does not inherit registrations that another
 * file left behind (the state and the default registry live for the whole bun process). Call it in `beforeEach` and
 * `afterEach` of every file that counts listeners.
 */
export function resetListenerState(): void {
  getDefaultShortcutRegistry().dispose();
  const state = getListenerState();
  if (state === undefined) return;
  state.dispatchers.clear();
  if (state.target !== undefined) {
    try {
      state.target.removeEventListener("keydown", state.listener);
    } catch {
      // The document may already be gone.
    }
    state.target = undefined;
  }
}
