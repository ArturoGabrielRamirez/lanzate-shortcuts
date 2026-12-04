// Key name tables. Pure data and lookups: no DOM access, no side effects at import time.

/** Canonical modifier names, in the order used by `normalized`. */
export const MODIFIER_ORDER = ["mod", "ctrl", "alt", "shift", "meta"] as const;
export type ModifierName = (typeof MODIFIER_ORDER)[number];

const MODIFIER_ALIASES: Readonly<Record<string, ModifierName>> = {
  mod: "mod",
  ctrl: "ctrl",
  control: "ctrl",
  alt: "alt",
  option: "alt",
  opt: "alt",
  shift: "shift",
  meta: "meta",
  cmd: "meta",
  command: "meta",
};

/** Canonical modifier for a (lower-case) name or alias, or undefined. */
export function resolveModifierAlias(name: string): ModifierName | undefined {
  return Object.hasOwn(MODIFIER_ALIASES, name) ? MODIFIER_ALIASES[name] : undefined;
}

interface NamedKey {
  /** Text shown in hints (non-Mac and Mac alike). */
  readonly display: string;
  /** Name used in `aria-keyshortcuts`. */
  readonly aria: string;
  /** Value of `KeyboardEvent.key` (compared lower-cased when matching by key). */
  readonly eventKey: string;
  /** Value of `KeyboardEvent.code`, when the key has a stable physical code. */
  readonly eventCode?: string | undefined;
}

const NAMED_KEYS: Readonly<Record<string, NamedKey>> = {
  escape: { display: "Esc", aria: "Escape", eventKey: "Escape", eventCode: "Escape" },
  enter: { display: "Enter", aria: "Enter", eventKey: "Enter", eventCode: "Enter" },
  space: { display: "Space", aria: "Space", eventKey: " ", eventCode: "Space" },
  tab: { display: "Tab", aria: "Tab", eventKey: "Tab", eventCode: "Tab" },
  backspace: { display: "Backspace", aria: "Backspace", eventKey: "Backspace", eventCode: "Backspace" },
  delete: { display: "Del", aria: "Delete", eventKey: "Delete", eventCode: "Delete" },
  arrowup: { display: "↑", aria: "ArrowUp", eventKey: "ArrowUp", eventCode: "ArrowUp" },
  arrowdown: { display: "↓", aria: "ArrowDown", eventKey: "ArrowDown", eventCode: "ArrowDown" },
  arrowleft: { display: "←", aria: "ArrowLeft", eventKey: "ArrowLeft", eventCode: "ArrowLeft" },
  arrowright: { display: "→", aria: "ArrowRight", eventKey: "ArrowRight", eventCode: "ArrowRight" },
  home: { display: "Home", aria: "Home", eventKey: "Home", eventCode: "Home" },
  end: { display: "End", aria: "End", eventKey: "End", eventCode: "End" },
  pageup: { display: "PageUp", aria: "PageUp", eventKey: "PageUp", eventCode: "PageUp" },
  pagedown: { display: "PageDown", aria: "PageDown", eventKey: "PageDown", eventCode: "PageDown" },
  insert: { display: "Insert", aria: "Insert", eventKey: "Insert", eventCode: "Insert" },
  plus: { display: "+", aria: "Plus", eventKey: "+" },
  comma: { display: ",", aria: ",", eventKey: ",", eventCode: "Comma" },
};

const KEY_ALIASES: Readonly<Record<string, string>> = {
  esc: "escape",
  return: "enter",
  del: "delete",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
};

const FUNCTION_KEY = /^f([1-9]|1\d|2[0-4])$/;

/**
 * Symbols with a stable physical position on a US keyboard. Used ONLY for `matchBy: "code"`;
 * matching by key never reads `event.code`.
 */
const SYMBOL_CODES: Readonly<Record<string, string>> = {
  "/": "Slash",
  ".": "Period",
  ";": "Semicolon",
  "'": "Quote",
  "[": "BracketLeft",
  "]": "BracketRight",
  "\\": "Backslash",
  "-": "Minus",
  "=": "Equal",
  "`": "Backquote",
};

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
