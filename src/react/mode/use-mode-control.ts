import { isHintMode } from "../../core/hint-mode/is-hint-mode";
import type { HintMode } from "../../core/hint-mode/types/hint-mode";
import { useHintMode } from "../use-hint-mode";
import { DEFAULT_CONTROL_MODES } from "./constants/mode-control-defaults";
import type { UseModeControlOptions } from "./types/use-mode-control-options";
import type { UseModeControlResult } from "./types/use-mode-control-result";

/** Valid ids only (`isHintMode`), first occurrence kept, caller order. */
function resolveModes(modes: readonly HintMode[] | undefined): readonly HintMode[] {
  const source = modes ?? DEFAULT_CONTROL_MODES;
  const resolved: HintMode[] = [];
  for (const mode of source) {
    if (isHintMode(mode) && !resolved.includes(mode)) resolved.push(mode);
  }
  return resolved;
}

/**
 * Private: the rule shared by the mode controls (toggle, cycle button, select), so they cannot drift. The controlled
 * rule, the `modes` filter and the cycle order live here. `useHintMode()` is always called (fixed hook order); a
 * controlled `value` just ignores its result. No effects, timers or listeners.
 */
export function useModeControl({
  value,
  onChange,
  modes,
}: UseModeControlOptions = {}): UseModeControlResult {
  const [storedMode, setStoredMode] = useHintMode();
  const resolved = resolveModes(modes);
  const mode = value ?? storedMode;

  function select(chosen: HintMode): void {
    if (value === undefined) setStoredMode(chosen);
    onChange?.(chosen);
  }

  function next(): void {
    const first = resolved[0];
    if (first === undefined) return;
    const index = resolved.indexOf(mode);
    select(index === -1 ? first : (resolved[(index + 1) % resolved.length] ?? first));
  }

  return { mode, modes: resolved, select, next };
}
