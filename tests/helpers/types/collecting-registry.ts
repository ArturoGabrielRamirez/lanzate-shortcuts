import type { ShortcutRegistry, ShortcutWarning } from "../../../src/core";

export interface CollectingRegistry {
  readonly registry: ShortcutRegistry;
  /** Every warning the registry reported, in order. */
  readonly warnings: ShortcutWarning[];
}
