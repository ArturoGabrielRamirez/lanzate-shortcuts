// Decides whether one key event equals one parsed shortcut. Pure: reads the event, mutates nothing.
// Repeat handling and focus rules are not here (see `dispatch` and `focus.ts`).
import { IME_EVENT_KEY, IME_KEY_CODE, UNRELIABLE_EVENT_KEYS } from "./constants/ignored-event-keys";
import { getEventCode, getEventKey } from "./key-names";
import { resolveModifiers } from "./resolve-modifiers";
import type { KeyCombo } from "./types/key-combo";
import type { MatchOptions } from "./types/match-options";
import type { ParsedShortcut } from "./types/parsed-shortcut";
import type { ShortcutKeyEvent } from "./types/shortcut-key-event";

/**
 * IME composition never matches. Dead and unknown keys are ignored only when matching by key: with
 * `matchBy: "code"` they are legitimate (macOS reports Option+E as `Dead`).
 */
function isIgnoredEvent(event: ShortcutKeyEvent, options: MatchOptions): boolean {
  if (event.isComposing || event.keyCode === IME_KEY_CODE || event.key === IME_EVENT_KEY)
    return true;
  return options.matchBy === "key" && UNRELIABLE_EVENT_KEYS.has(event.key);
}

/** A single character that is neither a letter nor a digit (`?`, `!`, `/`, `.` ...). */
function isShiftedSymbolKey(key: string): boolean {
  return Array.from(key).length === 1 && !/[\p{L}\p{N}]/u.test(key);
}

function shiftMatches(
  combo: KeyCombo,
  event: ShortcutKeyEvent,
  options: MatchOptions,
  shift: boolean,
): boolean {
  if (shift === event.shiftKey) return true;
  // Shifted-symbol rule: "?" matches where `?` needs Shift, because event.key already is "?".
  return (
    options.matchBy === "key" && !shift && isShiftedSymbolKey(combo.key) && event.key === combo.key
  );
}

function keyMatches(combo: KeyCombo, event: ShortcutKeyEvent, options: MatchOptions): boolean {
  if (options.matchBy === "code") {
    const code = getEventCode(combo.key);
    return code !== undefined && event.code === code;
  }
  return event.key.toLowerCase() === getEventKey(combo.key).toLowerCase();
}

/** True when `event` has exactly the keys of `parsed`. Does not look at repeat or focus. */
export function matchesEvent(
  parsed: ParsedShortcut,
  event: ShortcutKeyEvent,
  options: MatchOptions,
): boolean {
  const combo = parsed.steps[0];
  if (combo === undefined) return false;
  // Some extensions and autofill dispatch keyboard events without `key`; the type says string, runtime may not.
  if (typeof event.key !== "string") return false;
  if (isIgnoredEvent(event, options)) return false;

  // Windows reports AltGr as Ctrl+Alt: ignore both and trust event.key.
  const altGraph = event.getModifierState?.("AltGraph") === true;
  const ctrlKey = altGraph ? false : event.ctrlKey;
  const altKey = altGraph ? false : event.altKey;

  const wanted = resolveModifiers(combo, options.platform);
  if (wanted.ctrl !== ctrlKey || wanted.alt !== altKey || wanted.meta !== event.metaKey)
    return false;
  if (!shiftMatches(combo, event, options, wanted.shift)) return false;
  return keyMatches(combo, event, options);
}
