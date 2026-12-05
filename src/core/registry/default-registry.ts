import { DEFAULT_REGISTRY_KEY } from "./constants/default-registry-key";
import { createListenerHooks } from "./listener-hooks";
import { createRegistryWithHooks } from "./registry";
import type { DefaultRegistryHolder } from "./types/default-registry-holder";
import type { ShortcutRegistry } from "./types/shortcut-registry";

/**
 * Lazily created, process-global default registry (works with no provider). It uses default options and cannot be
 * configured: to translate labels, change the storage key or force warnings, create a registry with
 * `createShortcutRegistry(options)` and pass it to `ShortcutProvider`. It lives on a versioned `Symbol.for` slot of
 * `globalThis` (non-configurable, non-writable), so duplicate copies of the library share one. On a server it is
 * shared across requests; use `createShortcutRegistry()` per request when registering on the server.
 */
export function getDefaultShortcutRegistry(): ShortcutRegistry {
  const holder = globalThis as unknown as DefaultRegistryHolder;
  const existing = holder[DEFAULT_REGISTRY_KEY];
  if (existing !== undefined) return existing;
  const created = createRegistryWithHooks({}, createListenerHooks());
  Object.defineProperty(globalThis, DEFAULT_REGISTRY_KEY, {
    value: created,
    configurable: false,
    enumerable: false,
    writable: false,
  });
  return created;
}
