import type { UseHintModeResult } from "../../../src/react";

export interface HintModeProbeProps {
  /** Receives every `[mode, setMode]` tuple the hook returns, in render order. */
  onResult?: ((result: UseHintModeResult) => void) | undefined;
}
