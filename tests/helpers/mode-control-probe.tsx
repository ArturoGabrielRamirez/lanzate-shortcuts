import { useModeControl } from "../../src/react/mode/use-mode-control";
import type { ModeControlProbeProps } from "./types/mode-control-probe-props";

/** Calls the private `useModeControl` hook, hands every result to `onResult` and renders the mode as text. */
export function ModeControlProbe({ options, onResult }: ModeControlProbeProps): React.JSX.Element {
  const result = useModeControl(options);
  onResult?.(result);
  return <output>{result.mode}</output>;
}
