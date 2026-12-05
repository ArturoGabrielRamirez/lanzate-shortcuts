import type { ShortcutRegistry } from "./shortcut-registry";

/** `globalThis` seen as a bag of symbol-keyed slots. */
export type DefaultRegistryHolder = Record<symbol, ShortcutRegistry | undefined>;
