import { useContext } from "react";
import type { ReactElement } from "react";
import { getDefaultShortcutRegistry } from "../core/registry/default-registry";
import type { ShortcutRegistry } from "../core/registry/types/shortcut-registry";
import { ShortcutRegistryContext } from "./constants/shortcut-registry-context";
import type { ShortcutProviderProps } from "./types/shortcut-provider-props";

/**
 * Makes `registry` the one used by every shortcut hook below it. Renders no DOM element. The context value is
 * the registry itself, so it only changes when the caller passes a different registry.
 */
export function ShortcutProvider({ registry, children }: ShortcutProviderProps): ReactElement {
  return (
    <ShortcutRegistryContext.Provider value={registry}>{children}</ShortcutRegistryContext.Provider>
  );
}

/** The provider's registry, or the process-global default registry when there is no provider. */
export function useShortcutRegistry(): ShortcutRegistry {
  return useContext(ShortcutRegistryContext) ?? getDefaultShortcutRegistry();
}
