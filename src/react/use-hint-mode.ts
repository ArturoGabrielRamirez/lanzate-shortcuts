import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useShortcutRegistry } from "./registry-context";
import type { UseHintModeResult } from "./types/use-hint-mode-result";

/**
 * `[mode, setMode]` for the registry's hint mode store. The first render is the default mode on the server and on
 * the client (same output, no hydration mismatch). The stored value is read by `hydrate()` after mount, and a
 * different stored mode then triggers a normal re-render.
 */
export function useHintMode(): UseHintModeResult {
  const store = useShortcutRegistry().hintMode;
  const mode = useSyncExternalStore(store.subscribe, store.getMode, store.getServerMode);

  useEffect(() => {
    store.hydrate();
  }, [store]);

  return useMemo<UseHintModeResult>(() => [mode, store.setMode], [mode, store]);
}
