import type { HintModeStorage } from "./types/hint-mode-storage";
import type { StorageLike } from "./types/storage-like";

/** Reads `globalThis.localStorage` on every call; accessing it can throw (sandboxed iframes). */
function getLocalStorage(): StorageLike | undefined {
  try {
    const storage = (globalThis as { localStorage?: StorageLike | undefined }).localStorage;
    return storage ?? undefined;
  } catch {
    return undefined;
  }
}

/** Persists in `localStorage`. Lazy and guarded: returns null or does nothing when unavailable, never throws. */
export function createLocalStorageAdapter(): HintModeStorage {
  return {
    get(key) {
      try {
        return getLocalStorage()?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        getLocalStorage()?.setItem(key, value);
      } catch {
        // Private mode or quota: the mode stays in memory only.
      }
    },
  };
}

/** Non-persistent storage backed by a `Map`. For tests and as the explicit opt-out. */
export function createMemoryStorage(): HintModeStorage {
  const values = new Map<string, string>();
  return {
    get: (key) => values.get(key) ?? null,
    set(key, value) {
      values.set(key, value);
    },
  };
}
