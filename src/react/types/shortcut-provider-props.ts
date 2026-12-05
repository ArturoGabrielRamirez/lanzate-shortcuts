import type { ReactNode } from "react";
import type { ShortcutRegistry } from "../../core/registry/types/shortcut-registry";

export interface ShortcutProviderProps {
  /** Required: the provider exists to inject an isolated registry (see `createShortcutRegistry`). */
  registry: ShortcutRegistry;
  children: ReactNode;
}
