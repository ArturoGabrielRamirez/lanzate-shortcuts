import { HINT_MODES } from "./constants/hint-modes";
import type { HintMode } from "./types/hint-mode";

export function isHintMode(value: unknown): value is HintMode {
  return typeof value === "string" && (HINT_MODES as readonly string[]).includes(value);
}
