import { useShortcuts } from "../../src/react";
import type { ShortcutEntry } from "../../src/core";
import type { ShortcutsProbeProps } from "./types/shortcuts-probe-props";

/** Calls `useShortcuts`, hands every snapshot to `onSnapshot` and renders the keys as text. */
export function ShortcutsProbe({ options, onSnapshot }: ShortcutsProbeProps): React.JSX.Element {
  const list: readonly ShortcutEntry[] = useShortcuts(options);
  onSnapshot?.(list);
  return <output>{list.map((entry) => entry.keys).join(",")}</output>;
}
