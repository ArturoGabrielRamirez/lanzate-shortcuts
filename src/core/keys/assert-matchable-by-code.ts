import { getEventCode } from "./key-names";
import { createShortcutParseError } from "./parse-keys";
import type { ParsedShortcut } from "./types/parsed-shortcut";

/**
 * Throws a ShortcutParseError when `parsed` cannot be matched by physical position (`matchBy: "code"`), for example
 * `?`, which has no fixed key on every keyboard. Called by `register` for entries that use `matchBy: "code"`.
 */
export function assertMatchableByCode(keys: string, parsed: ParsedShortcut): void {
  const combo = parsed.steps[0];
  if (combo === undefined || getEventCode(combo.key) !== undefined) return;
  throw createShortcutParseError(
    `Invalid shortcut ${JSON.stringify(keys)}: "${combo.key}" has no fixed physical position, so it cannot be ` +
      'used with matchBy: "code". Write the unshifted key with "shift+" (for example "shift+/"), or use matchBy: "key".',
  );
}
