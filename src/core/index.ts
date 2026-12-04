// Framework-agnostic core: registry, scopes and key engine.
// Rule: nothing in `src/core` may import React (enforced by ESLint).
export { parseKeys, isShortcutParseError } from "./parse-keys";
export type { KeyCombo, ParsedShortcut, ShortcutParseError } from "./parse-keys";
export { detectPlatform } from "./platform";
export type { Platform } from "./platform";
export { formatShortcut, getKeyParts, getAriaKeyShortcuts } from "./format-keys";
export type { FormatOptions } from "./format-keys";
