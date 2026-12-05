// Framework-agnostic core: registry, scopes and key engine.
// Rule: nothing in `src/core` may import React (enforced by ESLint).
export { parseKeys, isShortcutParseError } from "./keys/parse-keys";
export type { KeyCombo } from "./keys/types/key-combo";
export type { ParsedShortcut } from "./keys/types/parsed-shortcut";
export type { ShortcutParseError } from "./keys/types/shortcut-parse-error";
export { detectPlatform } from "./keys/platform";
export type { Platform } from "./keys/types/platform";
export { formatShortcut, getKeyParts, getAriaKeyShortcuts } from "./keys/format-keys";
export type { FormatOptions } from "./keys/types/format-options";
export type { ShortcutKeyEvent } from "./keys/types/shortcut-key-event";
export { HINT_MODES } from "./hint-mode/constants/hint-modes";
export { isHintMode } from "./hint-mode/is-hint-mode";
export { createLocalStorageAdapter, createMemoryStorage } from "./hint-mode/hint-mode-storage";
export { createHintModeStore } from "./hint-mode/hint-mode-store";
export type { HintMode } from "./hint-mode/types/hint-mode";
export type { HintModeStorage } from "./hint-mode/types/hint-mode-storage";
export type { HintModeStoreOptions } from "./hint-mode/types/hint-mode-store-options";
export type { HintModeStore } from "./hint-mode/types/hint-mode-store";
