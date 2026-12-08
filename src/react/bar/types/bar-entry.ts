import type { ShortcutEntry } from "../../../core/registry/types/shortcut-entry";

/** One row of the bar: the registry entry and its resolved, non-empty label. */
export interface BarEntry {
  readonly entry: ShortcutEntry;
  readonly label: string;
}
