import type { Platform } from "../keys/types/platform";
import { getSignature } from "./conflicts";
import type { ShortcutEntry } from "./types/shortcut-entry";

/**
 * `higher` covers `lower` when it can fire wherever `lower` can: it has no `ignoreWhenFocusWithin` and either runs
 * in inputs or `lower` does not. Dispatch falls through when a higher entry fails its focus rules, so a lower entry
 * that is not covered must stay listed.
 */
function covers(higher: ShortcutEntry, lower: ShortcutEntry): boolean {
  return (
    higher.ignoreWhenFocusWithin.length === 0 && (higher.enableInInputs || !lower.enableInInputs)
  );
}

/**
 * The shortcuts that can fire for some focus: enabled, in a reachable scope, and not shadowed by an earlier entry
 * of the walk (top scope first, then highest `order` first) with the same signature that covers them.
 */
export function computeActiveShortcuts(
  entries: readonly ShortcutEntry[],
  scopes: readonly string[],
  platform: Platform,
): readonly ShortcutEntry[] {
  const active: ShortcutEntry[] = [];
  const signatures = new Map<ShortcutEntry, string>();
  for (const scope of scopes) {
    const inScope = entries
      .filter((entry) => entry.enabled && entry.scope === scope)
      .sort((a, b) => b.order - a.order);
    for (const entry of inScope) {
      const signature = getSignature(entry, platform);
      const shadowed = active.some(
        (earlier) => signatures.get(earlier) === signature && covers(earlier, entry),
      );
      if (shadowed) continue;
      signatures.set(entry, signature);
      active.push(entry);
    }
  }
  return Object.freeze(active);
}
