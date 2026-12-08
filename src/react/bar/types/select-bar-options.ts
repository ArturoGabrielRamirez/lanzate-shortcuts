import type { ShortcutEntry } from "../../../core/registry/types/shortcut-entry";

export interface SelectBarOptions {
  /** Keep only entries whose scope is in this list. `undefined`: every scope. */
  scopes?: readonly string[] | undefined;
  /** The label of an entry (the registry's `getLabel`, which applies `resolveLabel`). */
  getLabel: (entry: ShortcutEntry) => string | undefined;
}
