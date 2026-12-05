/** The part of the Web Storage API the local storage adapter reads. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
