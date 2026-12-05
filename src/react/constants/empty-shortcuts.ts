import type { ShortcutEntry } from "../../core/registry/types/shortcut-entry";

/** Server snapshot of `useShortcuts`: one frozen array, so the snapshot is referentially stable. */
export const EMPTY_SHORTCUTS: readonly ShortcutEntry[] = Object.freeze([]);
