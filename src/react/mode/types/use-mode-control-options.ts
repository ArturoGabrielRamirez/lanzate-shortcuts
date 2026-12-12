import type { HintMode } from "../../../core/hint-mode/types/hint-mode";

/** Input of the private `useModeControl` hook, shared by the three mode controls. */
export interface UseModeControlOptions {
  /** Controlled mode. When given it wins over the stored mode, and the store is never written. */
  value?: HintMode | undefined;
  /** Called with the chosen mode in controlled and uncontrolled use. */
  onChange?: ((mode: HintMode) => void) | undefined;
  /** Modes to offer, in order. Default: `HINT_MODES`. Unknown ids and duplicates are dropped. */
  modes?: readonly HintMode[] | undefined;
}
