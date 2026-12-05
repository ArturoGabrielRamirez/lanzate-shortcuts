import { LISTENER_KEY } from "./constants/listener-key";
import type { Dispatcher } from "./types/dispatcher";
import type { ListenerHolder } from "./types/listener-holder";
import type { ListenerState } from "./types/listener-state";

function createState(): ListenerState {
  const dispatchers = new Set<Dispatcher>();
  return {
    dispatchers,
    target: undefined,
    listener(event) {
      // A component that handled the key itself (preventDefault) keeps it.
      if (event.defaultPrevented) return;
      // Iterate over a copy: a handler may attach or detach registries while dispatching.
      for (const dispatcher of [...dispatchers]) {
        if (!dispatchers.has(dispatcher)) continue;
        if (dispatcher(event)) return;
      }
    },
  };
}

function getState(): ListenerState {
  const holder = globalThis as unknown as ListenerHolder;
  const existing = holder[LISTENER_KEY];
  if (existing !== undefined) return existing;
  const created = createState();
  Object.defineProperty(globalThis, LISTENER_KEY, {
    value: created,
    configurable: false,
    enumerable: false,
    writable: false,
  });
  return created;
}

function addToDocument(state: ListenerState): void {
  // `document` is read only here, never at import time. No document (SSR): the dispatcher is stored, nothing is added.
  if (typeof document === "undefined") return;
  if (state.target === document) return;
  if (state.target !== undefined) {
    // The global `document` was replaced while attached (test environments, iframe swaps): drop the old one.
    try {
      state.target.removeEventListener("keydown", state.listener);
    } catch {
      // The old document may already be gone; nothing to clean up.
    }
  }
  document.addEventListener("keydown", state.listener);
  state.target = document;
}

function removeFromDocument(state: ListenerState): void {
  const target = state.target;
  if (target === undefined) return;
  state.target = undefined;
  try {
    target.removeEventListener("keydown", state.listener);
  } catch {
    // The recorded document may already be gone.
  }
}

/**
 * Adds a registry's dispatcher to the one shared `keydown` listener (bubble phase). The listener is added to
 * `document` when the first dispatcher attaches and removed when the last one detaches. Returns an idempotent detach
 * function. Internal.
 */
export function attachDispatcher(dispatcher: Dispatcher): () => void {
  const state = getState();
  state.dispatchers.add(dispatcher);
  addToDocument(state);
  return () => {
    if (!state.dispatchers.delete(dispatcher)) return;
    if (state.dispatchers.size === 0) removeFromDocument(state);
  };
}
