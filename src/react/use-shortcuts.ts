import { useCallback, useSyncExternalStore } from "react";
import type { ShortcutEntry } from "../core/registry/types/shortcut-entry";
import { EMPTY_SHORTCUTS } from "./constants/empty-shortcuts";
import { useShortcutRegistry } from "./registry-context";
import type { UseShortcutsOptions } from "./types/use-shortcuts-options";

/**
 * Subscribes to the registry listing. By default (`activeOnly: true`) it lists the shortcuts that can fire now.
 * The array is the registry's cached snapshot, so it keeps the same identity until something changes. On the
 * server, and in the hydration render, it is one stable empty array.
 */
export function useShortcuts(options: UseShortcutsOptions = {}): readonly ShortcutEntry[] {
  const registry = useShortcutRegistry();
  const activeOnly = options.activeOnly ?? true;

  const getSnapshot = useCallback(
    (): readonly ShortcutEntry[] =>
      activeOnly ? registry.getActiveShortcuts() : registry.getShortcuts(),
    [registry, activeOnly],
  );
  const getServerSnapshot = useCallback((): readonly ShortcutEntry[] => EMPTY_SHORTCUTS, []);

  return useSyncExternalStore(registry.subscribe, getSnapshot, getServerSnapshot);
}
