import type { ShortcutEntry } from "../../core/registry/types/shortcut-entry";
import type { BarEntry } from "./types/bar-entry";
import type { SelectBarOptions } from "./types/select-bar-options";

/**
 * Picks what the bar shows: keeps the registry order (top scope first, then newest first), then the `scopes` filter,
 * then drops entries without a label, because the bar has nothing to say about them.
 */
export function selectBarEntries(
  entries: readonly ShortcutEntry[],
  { scopes, getLabel }: SelectBarOptions,
): readonly BarEntry[] {
  const result: BarEntry[] = [];
  for (const entry of entries) {
    if (scopes !== undefined && !scopes.includes(entry.scope)) continue;
    const label = getLabel(entry);
    if (label === undefined || label === "") continue;
    result.push({ entry, label });
  }
  return result;
}
