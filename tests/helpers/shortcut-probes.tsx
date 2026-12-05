import { useShortcut, useShortcutScope } from "../../src/react";
import type { ScopeProbeProps } from "./types/scope-probe-props";
import type { ShortcutProbeProps } from "./types/shortcut-probe-props";

const noop = () => {};

/** Calls `useShortcut` with its props and renders nothing. */
export function Shortcut({ keys, onPress = noop, options }: ShortcutProbeProps): null {
  useShortcut(keys, onPress, options);
  return null;
}

/** Calls `useShortcutScope` with its props and renders nothing. */
export function ScopeProbe({ scope, options }: ScopeProbeProps): null {
  useShortcutScope(scope, options);
  return null;
}
