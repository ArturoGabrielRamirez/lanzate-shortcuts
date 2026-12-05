import { assertMatchableByCode } from "../keys/assert-matchable-by-code";
import type { ParsedShortcut } from "../keys/types/parsed-shortcut";
import {
  DEFAULT_ALLOW_REPEAT,
  DEFAULT_ENABLE_IN_INPUTS,
  DEFAULT_ENABLED,
  DEFAULT_MATCH_BY,
  DEFAULT_PREVENT_DEFAULT,
} from "./constants/entry-defaults";
import { GLOBAL_SCOPE } from "./constants/global-scope";
import { assertScopeId } from "./scope-id";
import type { ShortcutEntry } from "./types/shortcut-entry";
import type { ShortcutOptions } from "./types/shortcut-options";
import type { ShortcutPatch } from "./types/shortcut-patch";

function toSelectorList(value: string | readonly string[] | undefined): readonly string[] {
  if (value === undefined) return [];
  return typeof value === "string" ? [value] : [...value];
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

/**
 * Builds the entry of a new registration, applying defaults. Throws for an empty scope, and for a `matchBy: "code"`
 * shortcut whose key has no fixed physical position. `id` doubles as `order` (both are monotonic).
 */
export function createEntry(
  id: number,
  keys: string,
  parsed: ParsedShortcut,
  options: ShortcutOptions,
): ShortcutEntry {
  const scope = options.scope ?? GLOBAL_SCOPE;
  assertScopeId(scope);
  const matchBy = options.matchBy ?? DEFAULT_MATCH_BY;
  if (matchBy === "code") assertMatchableByCode(keys, parsed);
  return {
    id,
    keys,
    normalized: parsed.normalized,
    parsed,
    scope,
    label: options.label,
    enabled: options.enabled ?? DEFAULT_ENABLED,
    matchBy,
    enableInInputs: options.enableInInputs ?? DEFAULT_ENABLE_IN_INPUTS,
    ignoreWhenFocusWithin: toSelectorList(options.ignoreWhenFocusWithin),
    preventDefault: options.preventDefault ?? DEFAULT_PREVENT_DEFAULT,
    allowRepeat: options.allowRepeat ?? DEFAULT_ALLOW_REPEAT,
    order: id,
  };
}

/**
 * Applies a patch. A key present in the patch replaces that option (`undefined` resets it to its default); an
 * absent key keeps the current value. Returns `entry` itself when nothing changed. Throws before changing anything
 * when the new scope or `matchBy` is invalid.
 */
export function applyPatch(entry: ShortcutEntry, patch: ShortcutPatch): ShortcutEntry {
  const has = (key: keyof ShortcutOptions): boolean => Object.hasOwn(patch, key);
  const scope = has("scope") ? (patch.scope ?? GLOBAL_SCOPE) : entry.scope;
  assertScopeId(scope);
  const matchBy = has("matchBy") ? (patch.matchBy ?? DEFAULT_MATCH_BY) : entry.matchBy;
  if (matchBy === "code" && matchBy !== entry.matchBy)
    assertMatchableByCode(entry.keys, entry.parsed);
  const ignoreWhenFocusWithin = has("ignoreWhenFocusWithin")
    ? toSelectorList(patch.ignoreWhenFocusWithin)
    : entry.ignoreWhenFocusWithin;
  const next: ShortcutEntry = {
    ...entry,
    scope,
    matchBy,
    label: has("label") ? patch.label : entry.label,
    enabled: has("enabled") ? (patch.enabled ?? DEFAULT_ENABLED) : entry.enabled,
    enableInInputs: has("enableInInputs")
      ? (patch.enableInInputs ?? DEFAULT_ENABLE_IN_INPUTS)
      : entry.enableInInputs,
    ignoreWhenFocusWithin: sameList(ignoreWhenFocusWithin, entry.ignoreWhenFocusWithin)
      ? entry.ignoreWhenFocusWithin
      : ignoreWhenFocusWithin,
    preventDefault: has("preventDefault")
      ? (patch.preventDefault ?? DEFAULT_PREVENT_DEFAULT)
      : entry.preventDefault,
    allowRepeat: has("allowRepeat")
      ? (patch.allowRepeat ?? DEFAULT_ALLOW_REPEAT)
      : entry.allowRepeat,
  };
  const unchanged =
    next.scope === entry.scope &&
    next.matchBy === entry.matchBy &&
    next.label === entry.label &&
    next.enabled === entry.enabled &&
    next.enableInInputs === entry.enableInInputs &&
    next.ignoreWhenFocusWithin === entry.ignoreWhenFocusWithin &&
    next.preventDefault === entry.preventDefault &&
    next.allowRepeat === entry.allowRepeat;
  return unchanged ? entry : next;
}
