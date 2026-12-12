import type { HintMode } from "../../../core/hint-mode/types/hint-mode";

/** Output of the private `useModeControl` hook. */
export interface UseModeControlResult {
  /** The current mode: `value` when controlled, otherwise the stored mode. */
  mode: HintMode;
  /** The resolved modes to offer: valid ids only, no duplicates, in the given order. */
  modes: readonly HintMode[];
  /** Choose a mode. Uncontrolled writes the store; `onChange` is called in both cases. */
  select: (mode: HintMode) => void;
  /** Select the mode after the current one in `modes` (wraps; the first one when the current is not in `modes`). */
  next: () => void;
}
