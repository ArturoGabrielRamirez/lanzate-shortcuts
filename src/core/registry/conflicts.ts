import { resolveModifiers } from "../keys/resolve-modifiers";
import type { Platform } from "../keys/types/platform";
import type { ShortcutEntry } from "./types/shortcut-entry";
import type { Warner } from "./types/warner";

/**
 * Platform-resolved identity of an entry's combination plus `matchBy`: `mod+k` equals `ctrl+k` on "other" and
 * `meta+k` on "mac". A `key` entry and a `code` entry have different signatures (they can match one event, but
 * that cannot be known statically).
 */
export function getSignature(entry: ShortcutEntry, platform: Platform): string {
  const combo = entry.parsed.steps[0];
  if (combo === undefined) return `${entry.normalized}|${entry.matchBy}`;
  const wanted = resolveModifiers(combo, platform);
  const modifiers = [
    wanted.ctrl ? "ctrl" : "",
    wanted.alt ? "alt" : "",
    wanted.shift ? "shift" : "",
    wanted.meta ? "meta" : "",
  ].filter((part) => part !== "");
  return `${modifiers.join("+")}|${combo.key}|${entry.matchBy}`;
}

function describe(entry: ShortcutEntry): string {
  return `${JSON.stringify(entry.label ?? entry.keys)} (#${entry.id})`;
}

/**
 * Warns once per (scope, signature, pair of ids) for every other enabled entry in the same scope that has the same
 * signature as `entry`. Call it after `entry` is registered, or after an update made it enabled or moved it.
 */
export function reportConflicts(
  entry: ShortcutEntry,
  entries: readonly ShortcutEntry[],
  platform: Platform,
  warner: Warner,
): void {
  if (!entry.enabled) return;
  const signature = getSignature(entry, platform);
  for (const other of entries) {
    if (other.id === entry.id || !other.enabled || other.scope !== entry.scope) continue;
    if (getSignature(other, platform) !== signature) continue;
    const [first, second] = other.order < entry.order ? [other, entry] : [entry, other];
    warner.warnOnce(`duplicate|${entry.scope}|${signature}|${first.id}|${second.id}`, {
      code: "duplicate-shortcut",
      message:
        `${JSON.stringify(second.normalized)} in scope ${JSON.stringify(entry.scope)} is registered twice: ` +
        `${describe(first)} and ${describe(second)}. The last one registered wins.`,
    });
  }
}
