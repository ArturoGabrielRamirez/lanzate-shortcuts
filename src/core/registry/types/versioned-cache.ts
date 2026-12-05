export interface VersionedCache<T> {
  /** Returns the same value until `version` changes, then recomputes. */
  get(version: number): T;
}
