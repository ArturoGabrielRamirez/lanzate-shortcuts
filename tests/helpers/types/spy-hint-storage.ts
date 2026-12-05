import type { HintModeStorage } from "../../../src/core";

export interface SpyHintStorage {
  readonly storage: HintModeStorage;
  /** What the storage holds right now, by key. */
  readonly data: Map<string, string>;
  readonly calls: { get: number; set: number };
}

export interface SpyHintStorageOptions {
  /** Value stored under the default key before the test starts. */
  initial?: string | undefined;
  throwGet?: boolean | undefined;
  throwSet?: boolean | undefined;
}
