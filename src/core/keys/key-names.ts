// Key name lookups. Pure functions over the tables in `constants/`: no DOM access, no side effects at import time.
import { FUNCTION_KEY } from "./constants/function-key-pattern";
import { KEY_ALIASES } from "./constants/key-aliases";
import { MODIFIER_ALIASES } from "./constants/modifier-aliases";
import { NAMED_KEYS } from "./constants/named-keys";
import { SYMBOL_CODES } from "./constants/symbol-codes";
import type { ModifierName } from "./types/modifier-name";
import type { NamedKey } from "./types/named-key";

/** Canonical modifier for a (lower-case) name or alias, or undefined. */
export function resolveModifierAlias(name: string): ModifierName | undefined {
  return Object.hasOwn(MODIFIER_ALIASES, name) ? MODIFIER_ALIASES[name] : undefined;
}

/** Canonical named key for a (lower-case) name or alias, or undefined when it is not a named key. */
export function resolveNamedKey(name: string): string | undefined {
  const canonical = Object.hasOwn(KEY_ALIASES, name) ? KEY_ALIASES[name] : name;
  if (canonical === undefined) return undefined;
  if (Object.hasOwn(NAMED_KEYS, canonical) || FUNCTION_KEY.test(canonical)) return canonical;
  return undefined;
}

function functionKeyLabel(key: string): string | undefined {
  return FUNCTION_KEY.test(key) ? key.toUpperCase() : undefined;
}

function lookupNamed(key: string): NamedKey | undefined {
  return Object.hasOwn(NAMED_KEYS, key) ? NAMED_KEYS[key] : undefined;
}

/** Display text for a canonical key: `k` -> `K`, `escape` -> `Esc`, `f5` -> `F5`. */
export function getKeyDisplay(key: string): string {
  return lookupNamed(key)?.display ?? functionKeyLabel(key) ?? key.toUpperCase();
}

/** `aria-keyshortcuts` name for a canonical key: `k` -> `K`, `escape` -> `Escape`, `f5` -> `F5`. */
export function getKeyAriaName(key: string): string {
  return lookupNamed(key)?.aria ?? functionKeyLabel(key) ?? key.toUpperCase();
}

/** Expected `event.key` value (lower-case compare) for a canonical key. */
export function getEventKey(key: string): string {
  const named = lookupNamed(key);
  if (named !== undefined) return named.eventKey;
  return functionKeyLabel(key) ?? key;
}

/**
 * Expected `event.code` value for a canonical key, or undefined when the key cannot be matched by physical
 * position (for example `?`, or `plus`). Only for `matchBy: "code"`.
 */
export function getEventCode(key: string): string | undefined {
  const named = lookupNamed(key);
  if (named !== undefined) return named.eventCode;
  if (FUNCTION_KEY.test(key)) return key.toUpperCase();
  if (/^[a-z]$/.test(key)) return `Key${key.toUpperCase()}`;
  if (/^[0-9]$/.test(key)) return `Digit${key}`;
  return Object.hasOwn(SYMBOL_CODES, key) ? SYMBOL_CODES[key] : undefined;
}
