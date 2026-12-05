import type { ShortcutEntry } from "./shortcut-entry";
import type { ShortcutHandler } from "./shortcut-handler";

/** Internal record: the public entry plus the handler, which is not part of the entry. */
export interface RegisteredShortcut {
  readonly entry: ShortcutEntry;
  readonly handler: ShortcutHandler;
}
