import { isEditableTarget, isInsideSelector } from "../keys/focus";
import { matchesEvent } from "../keys/match-event";
import type { ShortcutKeyEvent } from "../keys/types/shortcut-key-event";
import type { DispatchContext } from "./types/dispatch-context";
import type { RegisteredShortcut } from "./types/registered-shortcut";

/**
 * Runs the matching rules for one event: reachable scopes top first, falling through a scope with no match; inside
 * a scope the highest `order` wins. The winner is chosen before its handler runs and no live state is iterated, so
 * handlers may register, unregister or push and pop scopes. A held key of a matched shortcut without `allowRepeat`
 * is consumed (preventDefault, no handler). Handler errors are not caught. Returns true when the event was consumed.
 */
export function dispatchEvent(event: ShortcutKeyEvent, context: DispatchContext): boolean {
  let editable: boolean | undefined;
  const isEditable = (): boolean => (editable ??= isEditableTarget(event));

  function canFire({ entry }: RegisteredShortcut): boolean {
    if (!entry.enabled) return false;
    if (
      !matchesEvent(entry.parsed, event, { platform: context.platform, matchBy: entry.matchBy })
    ) {
      return false;
    }
    if (!entry.enableInInputs && isEditable()) return false;
    return !(
      entry.ignoreWhenFocusWithin.length > 0 &&
      isInsideSelector(event, entry.ignoreWhenFocusWithin, context.onInvalidSelector)
    );
  }

  for (const scope of context.scopes) {
    let winner: RegisteredShortcut | undefined;
    for (const record of context.records) {
      if (record.entry.scope !== scope || !canFire(record)) continue;
      if (winner === undefined || record.entry.order > winner.entry.order) winner = record;
    }
    if (winner === undefined) continue;

    if (winner.entry.preventDefault) event.preventDefault();
    if (!event.repeat || winner.entry.allowRepeat) winner.handler(event, winner.entry);
    return true;
  }
  return false;
}
