import { createContext } from "react";
import type { ShortcutRegistry } from "../../core/registry/types/shortcut-registry";

/** `null` means "no provider": consumers fall back to the default registry. */
export const ShortcutRegistryContext = createContext<ShortcutRegistry | null>(null);
