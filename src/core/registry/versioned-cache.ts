import type { VersionedCache } from "./types/versioned-cache";

/** Keeps one computed value per version, so snapshots are the same instance until something changes. */
export function createVersionedCache<T>(compute: () => T): VersionedCache<T> {
  let cachedVersion: number | undefined;
  let value: T;
  return {
    get(version: number): T {
      if (cachedVersion !== version) {
        value = compute();
        cachedVersion = version;
      }
      return value;
    },
  };
}
