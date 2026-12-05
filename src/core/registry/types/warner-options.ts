import type { ShortcutRegistryOptions } from "./shortcut-registry-options";

export type WarnerOptions = Pick<ShortcutRegistryOptions, "warnings" | "onWarning">;
