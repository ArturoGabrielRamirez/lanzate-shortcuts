import type { ShortcutRegistry } from "../../src/core";

/** Counts how many times `registry` notifies its subscribers. `reset()` starts counting again from zero. */
export function countNotifications(registry: ShortcutRegistry) {
  let count = 0;
  const stop = registry.subscribe(() => {
    count += 1;
  });
  return {
    get count() {
      return count;
    },
    reset() {
      count = 0;
    },
    stop,
  };
}
