import type { ShortcutKeyEvent } from "../../keys/types/shortcut-key-event";
import type { ShortcutEntry } from "./shortcut-entry";

export type ShortcutHandler = (event: ShortcutKeyEvent, shortcut: ShortcutEntry) => void;
