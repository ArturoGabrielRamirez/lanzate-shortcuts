import { HINT_MODES } from "../../../core/hint-mode/constants/hint-modes";
import type { HintMode } from "../../../core/hint-mode/types/hint-mode";
import type { HintSize } from "../../hint/types/hint-size";

/** Modes a control offers when the caller gives none. */
export const DEFAULT_CONTROL_MODES: readonly HintMode[] = HINT_MODES;
export const DEFAULT_TOGGLE_SIZE: HintSize = "md";
