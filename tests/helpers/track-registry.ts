import { createShortcutRegistry } from "../../src/core";
import type { ShortcutRegistry } from "../../src/core";

const created: ShortcutRegistry[] = [];

/** An isolated registry (no warnings, non-Mac) that `disposeTracked` disposes, so a test cannot leak it. */
export function makeTracked(): ShortcutRegistry {
  const registry = createShortcutRegistry({ platform: "other", warnings: false });
  created.push(registry);
  return registry;
}

/** Disposes every registry made by `makeTracked` since the last call. Call it in `afterEach`. */
export function disposeTracked(): void {
  for (const registry of created.splice(0)) registry.dispose();
}
