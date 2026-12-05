import type { SpyHintStorage, SpyHintStorageOptions } from "./types/spy-hint-storage";

export const HINT_KEY = "lanzate-shortcuts:hint-mode";

/** A hint mode storage that counts calls, can start with a value and can throw on `get` or `set`. */
export function spyHintStorage(options: SpyHintStorageOptions = {}): SpyHintStorage {
  const data = new Map<string, string>();
  if (options.initial !== undefined) data.set(HINT_KEY, options.initial);
  const calls = { get: 0, set: 0 };
  return {
    data,
    calls,
    storage: {
      get(key) {
        calls.get += 1;
        if (options.throwGet) throw new Error("get failed");
        return data.get(key) ?? null;
      },
      set(key, value) {
        calls.set += 1;
        if (options.throwSet) throw new Error("quota");
        data.set(key, value);
      },
    },
  };
}
