/** Minimal synchronous storage. Use `createLocalStorageAdapter()` or your own `{ get, set }` object. */
export interface HintModeStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
}
