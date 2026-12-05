import type { ShortcutEntry } from "../../../src/core";
import type { UseShortcutsOptions } from "../../../src/react";

export interface ShortcutsProbeProps {
  options?: UseShortcutsOptions | undefined;
  onSnapshot?: ((list: readonly ShortcutEntry[]) => void) | undefined;
}
