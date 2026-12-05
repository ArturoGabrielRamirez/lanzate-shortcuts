import type { HintMode } from "./hint-mode";

export interface HintModeStore {
  /** Current mode. Equals the default until `hydrate()` or `setMode()` is called. */
  getMode(): HintMode;
  /** Always the default. Used as the server snapshot. */
  getServerMode(): HintMode;
  setMode(mode: HintMode): void;
  /** Reads storage once (after mount). Does nothing if already hydrated or if setMode ran first. */
  hydrate(): void;
  subscribe(listener: () => void): () => void;
}
