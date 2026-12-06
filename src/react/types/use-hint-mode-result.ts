import type { HintMode } from "../../core/hint-mode/types/hint-mode";

/** `[mode, setMode]`. `setMode` is stable for a given registry. */
export type UseHintModeResult = readonly [HintMode, (mode: HintMode) => void];
