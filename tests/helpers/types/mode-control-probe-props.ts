import type { UseModeControlOptions } from "../../../src/react/mode/types/use-mode-control-options";
import type { UseModeControlResult } from "../../../src/react/mode/types/use-mode-control-result";

export interface ModeControlProbeProps {
  /** Options handed to the private `useModeControl` hook. */
  options?: UseModeControlOptions | undefined;
  /** Receives every result the hook returns, in render order. */
  onResult?: ((result: UseModeControlResult) => void) | undefined;
}
