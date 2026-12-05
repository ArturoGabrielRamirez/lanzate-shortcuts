import { useEffect, useRef } from "react";
import type { ShortcutHandle } from "../core/registry/types/shortcut-handle";
import type { ShortcutHandler } from "../core/registry/types/shortcut-handler";
import type { ShortcutOptions } from "../core/registry/types/shortcut-options";
import { getIgnoreSelectorsKey } from "./ignore-selectors-key";
import { useShortcutRegistry } from "./registry-context";

/**
 * Registers `keys` while the component is mounted. `handler` may change every render without re-registering: the
 * registered function reads the latest one from a ref. Changing `keys`, `scope` or `matchBy` re-registers (a new,
 * higher `order`); the other options are applied with `handle.update`. An invalid `keys` string throws from the
 * effect, so the nearest error boundary sees it. Registers nothing during render, so it is safe on the server.
 */
export function useShortcut(
  keys: string,
  handler: ShortcutHandler,
  options: ShortcutOptions = {},
): void {
  const registry = useShortcutRegistry();
  const {
    label,
    scope,
    enabled,
    matchBy,
    enableInInputs,
    ignoreWhenFocusWithin,
    preventDefault,
    allowRepeat,
  } = options;
  const ignoreKey = getIgnoreSelectorsKey(ignoreWhenFocusWithin);

  const handlerRef = useRef(handler);
  const optionsRef = useRef(options);
  const handleRef = useRef<ShortcutHandle | null>(null);

  // Declared before the registration effect so the ref is current whenever a key can fire.
  useEffect(() => {
    handlerRef.current = handler;
    optionsRef.current = options;
  });

  useEffect(() => {
    const handle = registry.register(
      keys,
      (event, shortcut) => {
        handlerRef.current(event, shortcut);
      },
      optionsRef.current,
    );
    handleRef.current = handle;
    return () => {
      handleRef.current = null;
      handle.unregister();
    };
  }, [registry, keys, scope, matchBy]);

  useEffect(() => {
    const current = optionsRef.current;
    handleRef.current?.update({
      label: current.label,
      enabled: current.enabled,
      enableInInputs: current.enableInInputs,
      ignoreWhenFocusWithin: current.ignoreWhenFocusWithin,
      preventDefault: current.preventDefault,
      allowRepeat: current.allowRepeat,
    });
  }, [
    registry,
    keys,
    scope,
    matchBy,
    label,
    enabled,
    enableInInputs,
    ignoreKey,
    preventDefault,
    allowRepeat,
  ]);
}
