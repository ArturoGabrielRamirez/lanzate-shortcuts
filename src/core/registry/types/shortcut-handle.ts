import type { ShortcutPatch } from "./shortcut-patch";

export interface ShortcutHandle {
  readonly id: number;
  /** Idempotent. */
  unregister(): void;
  /**
   * Changes handler or any option except `keys`. Keeps `order`. A key present with `undefined` resets that option
   * to its default. Changing nothing does not notify subscribers. To change keys, unregister and register.
   */
  update(patch: ShortcutPatch): void;
}
