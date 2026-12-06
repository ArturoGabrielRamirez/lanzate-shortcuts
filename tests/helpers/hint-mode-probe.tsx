import { useHintMode } from "../../src/react";
import type { HintModeProbeProps } from "./types/hint-mode-probe-props";

/** Calls `useHintMode`, hands every result to `onResult` and renders the mode as text. */
export function HintModeProbe({ onResult }: HintModeProbeProps): React.JSX.Element {
  const result = useHintMode();
  onResult?.(result);
  return <output>{result[0]}</output>;
}
