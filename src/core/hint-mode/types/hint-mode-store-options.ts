import type { HintMode } from "./hint-mode";
import type { HintModeStorage } from "./hint-mode-storage";

export interface HintModeStoreOptions {
  /** Default: `createLocalStorageAdapter()`. */
  storage?: HintModeStorage | undefined;
  /** Default: "lanzate-shortcuts:hint-mode". */
  storageKey?: string | undefined;
  /** Default: "bar". */
  defaultMode?: HintMode | undefined;
}
