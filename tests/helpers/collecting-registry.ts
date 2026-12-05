import { createShortcutRegistry, type ShortcutRegistryOptions } from "../../src/core";
import type { ShortcutWarning } from "../../src/core";
import type { CollectingRegistry } from "./types/collecting-registry";

/** A registry on the "other" platform with warnings forced on and collected in an array. */
export function createCollectingRegistry(
  options: ShortcutRegistryOptions = {},
): CollectingRegistry {
  const warnings: ShortcutWarning[] = [];
  const registry = createShortcutRegistry({
    platform: "other",
    warnings: true,
    onWarning: (warning) => warnings.push(warning),
    ...options,
  });
  return { registry, warnings };
}
