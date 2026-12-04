import type { KeyCombo } from "./types/key-combo";
import type { Platform } from "./types/platform";
import type { ResolvedModifiers } from "./types/resolved-modifiers";

/** `mod` resolves to meta on "mac" and ctrl on "other", at use time. */
export function resolveModifiers(combo: KeyCombo, platform: Platform): ResolvedModifiers {
  const mac = platform === "mac";
  return {
    ctrl: combo.ctrl || (combo.mod && !mac),
    alt: combo.alt,
    shift: combo.shift,
    meta: combo.meta || (combo.mod && mac),
  };
}
