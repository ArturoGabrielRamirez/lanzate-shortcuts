import type { ShortcutKeyEvent } from "../../keys/types/shortcut-key-event";

/** A registry's `dispatch` function as the shared listener sees it. */
export type Dispatcher = (event: ShortcutKeyEvent) => boolean;
