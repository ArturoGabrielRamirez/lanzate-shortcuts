import type { KeyCombo } from "./key-combo";

/**
 * Parsed shortcut. `steps` has exactly one element in 0.x ("always length 1 in 0.x"). It is already an array so
 * key sequences ("g i") can be added later without changing this type. Under `noUncheckedIndexedAccess`
 * `steps[0]` is `KeyCombo | undefined`: read it with a check.
 */
export interface ParsedShortcut {
  readonly steps: readonly KeyCombo[];
  /** Canonical string, e.g. "mod+shift+k". Order: mod, ctrl, alt, shift, meta, key. Used for conflicts. */
  readonly normalized: string;
}
