import { useEffect } from "react";
import { useShortcutRegistry } from "./registry-context";
import type { UseShortcutScopeOptions } from "./types/use-shortcut-scope-options";

/**
 * Pushes `scope` while the component is mounted (and `active` is not false) and pops it on cleanup. Safe under
 * StrictMode (push, pop, push). A modal calls `useShortcutScope("modal", { exclusive: true })`.
 */
export function useShortcutScope(scope: string, options: UseShortcutScopeOptions = {}): void {
  const registry = useShortcutRegistry();
  const exclusive = options.exclusive ?? false;
  const active = options.active ?? true;

  useEffect(() => {
    if (!active) return undefined;
    return registry.pushScope(scope, { exclusive });
  }, [registry, scope, exclusive, active]);
}
