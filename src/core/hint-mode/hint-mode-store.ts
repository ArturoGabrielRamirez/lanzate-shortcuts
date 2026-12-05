import { DEFAULT_HINT_MODE } from "./constants/default-hint-mode";
import { DEFAULT_STORAGE_KEY } from "./constants/default-storage-key";
import { createLocalStorageAdapter } from "./hint-mode-storage";
import { isHintMode } from "./is-hint-mode";
import type { HintMode } from "./types/hint-mode";
import type { HintModeStore } from "./types/hint-mode-store";
import type { HintModeStoreOptions } from "./types/hint-mode-store-options";

/**
 * Persisted hint mode. The first state is always the default (same on server and client); storage is read by
 * `hydrate()` after mount. A throwing storage never propagates.
 */
export function createHintModeStore(options: HintModeStoreOptions = {}): HintModeStore {
  const storage = options.storage ?? createLocalStorageAdapter();
  const storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;
  const defaultMode = options.defaultMode ?? DEFAULT_HINT_MODE;
  const listeners = new Set<() => void>();
  let mode: HintMode = defaultMode;
  let hydrated = false;

  function notify(): void {
    for (const listener of [...listeners]) listener();
  }

  function hydrate(): void {
    if (hydrated) return;
    hydrated = true;
    let stored: unknown;
    try {
      stored = storage.get(storageKey);
    } catch {
      return;
    }
    if (isHintMode(stored) && stored !== mode) {
      mode = stored;
      notify();
    }
  }

  function setMode(next: HintMode): void {
    if (!isHintMode(next)) {
      throw new TypeError(`[lanzate-shortcuts] Invalid hint mode ${JSON.stringify(next)}.`);
    }
    hydrated = true;
    try {
      storage.set(storageKey, next);
    } catch {
      // Private mode or quota: keep the mode in memory.
    }
    if (next === mode) return;
    mode = next;
    notify();
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  return {
    getMode: () => mode,
    getServerMode: () => defaultMode,
    setMode,
    hydrate,
    subscribe,
  };
}
