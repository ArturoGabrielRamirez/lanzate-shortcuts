import type { ShortcutHandler } from "./shortcut-handler";
import type { ShortcutOptions } from "./shortcut-options";

export type ShortcutPatch = ShortcutOptions & { handler?: ShortcutHandler | undefined };
