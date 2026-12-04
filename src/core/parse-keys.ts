import { MODIFIER_ORDER, resolveModifierAlias, resolveNamedKey } from "./key-names";
import type { ModifierName } from "./key-names";

/** One combination: modifiers plus one key. `key` is canonical: lower-case single char or a named key. */
export interface KeyCombo {
  readonly mod: boolean; // unresolved; resolved against a Platform when matching or showing
  readonly ctrl: boolean;
  readonly alt: boolean;
  readonly shift: boolean;
  readonly meta: boolean;
  readonly key: string; // e.g. "k", "/", "?", "escape", "arrowup", "f5", "space", "comma"
}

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

/** Error thrown by `parseKeys` (and by `register` for an invalid string). `name` is "ShortcutParseError". */
export type ShortcutParseError = Error & { readonly name: "ShortcutParseError" };

const PARSE_ERROR_NAME = "ShortcutParseError";

/** Internal. Builds the error without a class: a plain `Error` with a fixed `name`. */
export function createShortcutParseError(message: string): ShortcutParseError {
  const error = new Error(message);
  error.name = PARSE_ERROR_NAME;
  return error as ShortcutParseError;
}

export function isShortcutParseError(value: unknown): value is ShortcutParseError {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { name?: unknown }).name === PARSE_ERROR_NAME
  );
}

function fail(input: string, reason: string): never {
  throw createShortcutParseError(`Invalid shortcut ${JSON.stringify(input)}: ${reason}`);
}

function isSingleChar(value: string): boolean {
  return Array.from(value).length === 1;
}

function parseKeyPart(input: string, raw: string): string {
  const key = raw.toLowerCase();

  if (/\s/.test(key)) {
    fail(input, "whitespace inside the key part; key sequences are not supported yet.");
  }
  if (key === ",") {
    fail(input, 'a bare "," is not allowed; write "comma" instead (for example "mod+comma").');
  }
  if (key.includes(",")) {
    fail(input, 'a "," separates alternatives, which are not supported; key sequences are not supported yet.');
  }
  if (isSingleChar(key)) return key;

  if (resolveModifierAlias(key) !== undefined) {
    fail(input, `"${raw}" is a modifier; a shortcut needs a key after it.`);
  }
  const named = resolveNamedKey(key);
  if (named === undefined) fail(input, `unknown key "${raw}".`);
  return named;
}

/**
 * Parses a key string such as "mod+shift+k" into a canonical, platform-free shortcut.
 * `mod` stays unresolved: it is resolved against a platform only when matching or showing.
 * Throws a ShortcutParseError with a readable message that quotes the input.
 */
export function parseKeys(keys: string): ParsedShortcut {
  const input = String(keys);
  const trimmed = input.trim();
  if (trimmed === "") fail(input, "the string is empty.");

  const segments = trimmed.split("+").map((segment) => segment.trim());
  if (segments.some((segment) => segment === "")) {
    if (trimmed.endsWith("+")) {
      fail(input, 'the "+" key must be written "plus" (for example "mod+plus").');
    }
    fail(input, 'empty segment around "+".');
  }

  const rawKey = segments[segments.length - 1] ?? "";
  const modifierSegments = segments.slice(0, -1);

  const found = new Set<ModifierName>();
  for (const segment of modifierSegments) {
    const modifier = resolveModifierAlias(segment.toLowerCase());
    if (modifier === undefined) fail(input, `unknown modifier "${segment}".`);
    if (found.has(modifier)) fail(input, `duplicate modifier "${modifier}".`);
    found.add(modifier);
  }
  if (found.has("mod") && (found.has("ctrl") || found.has("meta"))) {
    fail(input, '"mod" cannot be combined with "ctrl" or "meta" (ambiguous).');
  }

  const key = parseKeyPart(input, rawKey);
  const combo: KeyCombo = {
    mod: found.has("mod"),
    ctrl: found.has("ctrl"),
    alt: found.has("alt"),
    shift: found.has("shift"),
    meta: found.has("meta"),
    key,
  };
  const normalized = [...MODIFIER_ORDER.filter((name) => found.has(name)), key].join("+");
  return { steps: [combo], normalized };
}
