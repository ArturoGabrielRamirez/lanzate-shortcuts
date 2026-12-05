# Headless core: technical spec

Work folder: `agent-os/specs/2026-12-03-headless-core/`. Phase 2 of `agent-os/plan.md`.
Requirements: `planning/requirements.md` (💡 proposals treated as confirmed).
Revision: round 2 (after `reviews/plan-review-1.md`; see the last section for the finding-by-finding list).

## 1. Summary

- Builds a framework-agnostic core in `src/core`: key-string parser, matcher, formatter, registry, scope stack
  (with exclusive scopes for modals), conflict detection, a shared `keydown` listener and a persisted hint-mode store.
- Builds a thin React adapter in `src/react`: `useShortcut`, `useShortcutScope`, `useShortcuts`, `useHintMode`,
  `usePlatform` and an optional `ShortcutProvider`.
- Everything the contextual bar, inline hints and a future help dialog need is readable from one registry
  (`getShortcuts`, `getActiveShortcuts`, `subscribe`, formatters, `aria-keyshortcuts` strings).
- Not built: visual components, themes, `theme.css`, key sequences, help dialog, demo, cross-tab sync, priorities
  other than scope order plus registration order, any physical-position guessing when matching by `event.key`.
- Zero runtime dependencies. No Next, no `next-intl`. Functions only. Every export listed in 3.4 is public API from
  `0.1.0`.

## 2. Starting state of the code

The repo is a skeleton (phase 1). Verified by reading the files; there are no callers yet (both entries are `export {}`).

| What | Where | Change |
|---|---|---|
| Empty core entry (`export {}`) | `src/core/index.ts:1-3` | Becomes the public barrel of the core |
| Empty React entry (`export {}`) | `src/react/index.ts:1-2` | Becomes the public barrel of the adapter |
| tsconfig: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `"types": []` | `tsconfig.json` | None. `"types": []` means `process` is not typed in `src`, so dev detection declares a local `process` type (section 4.9). `exactOptionalPropertyTypes` is why every optional option is typed `?: T \| undefined` (section 3.1) |
| ESLint rule: `src/core` cannot import React/Next; classes banned | `eslint.config.js` | None. Keeps enforcing the layering |
| Two separate tsup configs (core entry; react entry with `"use client"` banner and `treeshake` off) | `tsup.config.ts:10-22` | Each entry bundles its own copy of any shared module, so `src/react` importing `src/core` duplicates core code in the react bundle. Handled by versioned process-global singletons (section 8) and proved by a dist-level test in stage 6 (section 10). A concrete fallback exists if that test fails (section 5) |
| `exports` map: `.` (core) and `./react` | `package.json` | None. No new subpath |
| `scripts` | `package.json` | Stage 6 adds one script, `test:dist` (build, then run `tests/dist`). No dependency |
| `core-env.test.ts` asserts the core loads with no DOM (`typeof document === "undefined"`) | `tests/core-env.test.ts:3-8` | Must keep passing: nothing in core touches `document`, `window`, `navigator` or `localStorage` at import time. New DOM tests must call `setupDom` in `beforeAll` and `cleanupDom` in `afterAll` so no DOM leaks into this file |
| Opt-in DOM helper (`setupDom`, `cleanupDom`) | `tests/dom.ts` | Reused by listener and React tests |
| `smoke.test.ts` loads both entries with a DOM | `tests/smoke.test.ts` | Must keep passing |
| `react` is an optional peer (`^18.2.0 \|\| ^19.0.0`) | `package.json` peerDependencies | None. Hooks use only APIs present in 18 (`useSyncExternalStore`, `useEffect`, `useRef`, `useContext`) |

## 3. Public API

All new. The package is `0.0.0` and `private`, so there is nothing to break. **Every export below is public API from
`0.1.0` and follows semver (`0.x`).** The owner decided to expose everything that tests or phase 3 might need
(including `dispatch`, `ShortcutKeyEvent`, `formatShortcut` and `parsed`), so each name here is a promise.

### 3.1 Core (`lanzate-shortcuts`)

Optional properties are typed `?: T | undefined` everywhere, so callers using `exactOptionalPropertyTypes` can pass
`cond ? value : undefined`. In options, `undefined` means "the default".

```ts
// ---- keys -------------------------------------------------------------------------------------

/** "mac" shows ⌘ and resolves `mod` to Meta. "other" shows Ctrl and resolves `mod` to Control. */
export type Platform = "mac" | "other";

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
export function isShortcutParseError(value: unknown): value is ShortcutParseError;
export function parseKeys(keys: string): ParsedShortcut; // throws ShortcutParseError

export function detectPlatform(): Platform; // "other" when there is no navigator (SSR)
export interface FormatOptions {
  platform?: Platform | undefined; // default: detectPlatform()
}
export function formatShortcut(keys: string | ParsedShortcut, options?: FormatOptions): string;
export function getKeyParts(keys: string | ParsedShortcut, options?: FormatOptions): readonly string[];
export function getAriaKeyShortcuts(keys: string | ParsedShortcut, options?: FormatOptions): string;

// ---- matching ---------------------------------------------------------------------------------

/**
 * The subset of KeyboardEvent the engine reads. Lets tests and non-DOM sources call `dispatch` directly.
 * No DOM types: `target` is `unknown` and is narrowed by duck typing, so consumers on a Node-only `lib` need
 * nothing extra. A real `KeyboardEvent` satisfies it.
 */
export interface ShortcutKeyEvent {
  readonly key: string;
  readonly code: string;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
  readonly metaKey: boolean;
  readonly repeat: boolean;
  readonly isComposing: boolean;
  readonly keyCode?: number | undefined; // 229 means IME
  readonly defaultPrevented?: boolean | undefined;
  readonly target: unknown;
  composedPath?(): readonly unknown[];
  getModifierState?(key: string): boolean;
  preventDefault(): void;
  /** Optional: lets a handler stop the event from reaching other listeners. */
  stopPropagation?(): void;
}

// ---- registering ------------------------------------------------------------------------------

export const GLOBAL_SCOPE = "global";

export interface ShortcutOptions {
  /** Plain text shown in hints. Optional (T2): unlabeled shortcuts are listed with `label: undefined`. */
  label?: string | undefined;
  /** Default: "global". Only fires while this scope is reachable in the stack. */
  scope?: string | undefined;
  /** Default: true. A disabled shortcut is not matched, not listed as active and cannot conflict. */
  enabled?: boolean | undefined;
  /** "key" (default) compares event.key; "code" compares event.code (physical position). */
  matchBy?: "key" | "code" | undefined;
  /** Default: false. Fire while focus is in a text-like input, textarea, select or contenteditable. */
  enableInInputs?: boolean | undefined;
  /** CSS selector(s). Do not fire when the event target is inside a matching element. */
  ignoreWhenFocusWithin?: string | readonly string[] | undefined;
  /** Default: true. Call event.preventDefault() when the shortcut fires (also on a suppressed repeat). */
  preventDefault?: boolean | undefined;
  /** Default: false. Run the handler again on key repeat (holding the key). */
  allowRepeat?: boolean | undefined;
}

export type ShortcutHandler = (event: ShortcutKeyEvent, shortcut: ShortcutEntry) => void;

/** Read-only view of a registered shortcut. Replaced by a new object on every update (stable snapshots). */
export interface ShortcutEntry {
  readonly id: number;
  readonly keys: string; // as written by the caller
  readonly normalized: string; // canonical form of `keys`
  readonly parsed: ParsedShortcut;
  readonly scope: string;
  readonly label: string | undefined;
  readonly enabled: boolean;
  readonly matchBy: "key" | "code";
  readonly enableInInputs: boolean;
  readonly ignoreWhenFocusWithin: readonly string[];
  readonly preventDefault: boolean;
  readonly allowRepeat: boolean;
  readonly order: number; // registration order; higher wins inside one scope
}

export interface ShortcutHandle {
  readonly id: number;
  /** Idempotent. */
  unregister(): void;
  /**
   * Changes handler or any option except `keys`. Keeps `order`. A key present with `undefined` resets that option
   * to its default. Changing nothing does not notify subscribers. To change keys, unregister and register.
   */
  update(patch: ShortcutPatch): void;
}
export type ShortcutPatch = ShortcutOptions & { handler?: ShortcutHandler | undefined };

// ---- registry ---------------------------------------------------------------------------------

export interface PushScopeOptions {
  /**
   * Default: false. When true, key presses never reach scopes below this one (global included): the scope is a
   * modal. See 4.6.
   */
  exclusive?: boolean | undefined;
}

export interface ShortcutWarning {
  readonly code: "duplicate-shortcut" | "invalid-selector";
  readonly message: string;
}

export interface ShortcutRegistryOptions {
  platform?: Platform | undefined; // default: detectPlatform() on first use
  /** "auto" (default) = on unless NODE_ENV is "production"; see 4.9. true/false force it. */
  warnings?: "auto" | boolean | undefined;
  /** Default: console.warn("[lanzate-shortcuts] " + message). */
  onWarning?: ((warning: ShortcutWarning) => void) | undefined;
  /** Turns the plain `label` into display text (i18n). Default: identity. */
  resolveLabel?: ((label: string, entry: ShortcutEntry) => string) | undefined;
  hintMode?: HintModeStoreOptions | undefined;
}

export interface ShortcutRegistry {
  register(keys: string, handler: ShortcutHandler, options?: ShortcutOptions): ShortcutHandle;
  /** Pushes a scope on top of the stack. Returns a pop function (idempotent). */
  pushScope(scope: string, options?: PushScopeOptions): () => void;
  /**
   * Scopes that key presses can reach, top first, without duplicates. Ends with GLOBAL_SCOPE unless an exclusive
   * scope cuts the stack (then it ends with that scope).
   */
  getActiveScopes(): readonly string[];
  /** Every registered shortcut, in registration order. Same array instance until something changes. */
  getShortcuts(): readonly ShortcutEntry[];
  /**
   * The shortcuts that can fire right now: enabled, scope reachable (4.6), and not shadowed by another entry with
   * the same resolved combination in the same or a higher scope (4.10). Ordered top scope first, then highest
   * `order` first. Same array instance until something changes.
   */
  getActiveShortcuts(): readonly ShortcutEntry[];
  /** Fires on register, unregister, effective update and scope push/pop. Not on hint-mode changes. */
  subscribe(listener: () => void): () => void;
  /**
   * Runs the matching rules for one event. Returns true when a shortcut consumed it (handler ran, or a held
   * key was swallowed, see 4.6). This is the same function the document listener calls.
   */
  dispatch(event: ShortcutKeyEvent): boolean;
  getLabel(entry: ShortcutEntry): string | undefined; // applies resolveLabel
  getPlatform(): Platform;
  readonly hintMode: HintModeStore;
  /** Unregisters everything, empties the stack, detaches from the document listener. For tests and teardown. */
  dispose(): void;
}

export function createShortcutRegistry(options?: ShortcutRegistryOptions): ShortcutRegistry;
/**
 * Lazily created, process-global default registry (works with no provider). It uses default options and cannot be
 * configured: to translate labels, change the storage key or force warnings, create a registry with
 * `createShortcutRegistry(options)` and pass it to `ShortcutProvider`.
 */
export function getDefaultShortcutRegistry(): ShortcutRegistry;

// ---- hint mode --------------------------------------------------------------------------------

export const HINT_MODES = ["bar", "inline", "disabled"] as const;
export type HintMode = (typeof HINT_MODES)[number];
export function isHintMode(value: unknown): value is HintMode;

/** Minimal synchronous storage. Use `createLocalStorageAdapter()` or your own `{ get, set }` object. */
export interface HintModeStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
}
export function createLocalStorageAdapter(): HintModeStorage; // lazy, never throws
export function createMemoryStorage(): HintModeStorage;

export interface HintModeStoreOptions {
  storage?: HintModeStorage | undefined; // default: createLocalStorageAdapter()
  storageKey?: string | undefined; // default: "lanzate-shortcuts:hint-mode"
  defaultMode?: HintMode | undefined; // default: "bar"
}

export interface HintModeStore {
  /** Current mode. Equals the default until `hydrate()` or `setMode()` is called. */
  getMode(): HintMode;
  /** Always the default. Used as the server snapshot. */
  getServerMode(): HintMode;
  setMode(mode: HintMode): void;
  /** Reads storage once (after mount). Does nothing if already hydrated or if setMode ran first. */
  hydrate(): void;
  subscribe(listener: () => void): () => void;
}
export function createHintModeStore(options?: HintModeStoreOptions): HintModeStore;
```

### 3.2 React adapter (`lanzate-shortcuts/react`)

```ts
export interface ShortcutProviderProps {
  registry: ShortcutRegistry; // required: the provider exists to inject an isolated registry
  children: ReactNode;
}
export function ShortcutProvider(props: ShortcutProviderProps): ReactElement;
export function useShortcutRegistry(): ShortcutRegistry; // provider's, else the default registry

/** Registers `keys` while the component is mounted. `handler` may change every render without re-registering. */
export function useShortcut(keys: string, handler: ShortcutHandler, options?: ShortcutOptions): void;

/** Pushes `scope` on mount (or while `active` is true) and pops it on unmount. */
export function useShortcutScope(
  scope: string,
  options?: PushScopeOptions & { active?: boolean | undefined },
): void;

/** Subscribes to the registry. Server snapshot: a stable empty array. */
export function useShortcuts(options?: { activeOnly?: boolean | undefined }): readonly ShortcutEntry[];

/** [mode, setMode]. First render equals the default on server and client; storage is read after mount. */
export function useHintMode(): readonly [HintMode, (mode: HintMode) => void];

/**
 * "other" on the server and in the hydration render; the registry's platform after hydration. A client-only root
 * has no server markup to match, so it shows the registry's platform from the first render.
 */
export function usePlatform(): Platform;
```

Types exported from the React entry: `ShortcutProviderProps`, `UseShortcutScopeOptions`, `UseShortcutsOptions` and
`UseHintModeResult`; consumers import core types from
`lanzate-shortcuts`.

### 3.3 CSS, `data-*`, `ls-*`

None in this work (phase 3).

### 3.4 Public surface, defaults and semver

Everything below is public from `0.1.0`. Nothing else is exported (no matcher, focus, listener, warner, scope-stack or
key-name internals).

| Entry | Exports |
|---|---|
| `lanzate-shortcuts` values | `parseKeys`, `isShortcutParseError`, `detectPlatform`, `formatShortcut`, `getKeyParts`, `getAriaKeyShortcuts`, `GLOBAL_SCOPE`, `createShortcutRegistry`, `getDefaultShortcutRegistry`, `HINT_MODES`, `isHintMode`, `createLocalStorageAdapter`, `createMemoryStorage`, `createHintModeStore` |
| `lanzate-shortcuts` types | `Platform`, `KeyCombo`, `ParsedShortcut`, `ShortcutParseError`, `FormatOptions`, `ShortcutKeyEvent`, `ShortcutOptions`, `ShortcutHandler`, `ShortcutEntry`, `ShortcutHandle`, `ShortcutPatch`, `PushScopeOptions`, `ShortcutWarning`, `ShortcutRegistryOptions`, `ShortcutRegistry` (includes `dispatch`), `HintMode`, `HintModeStorage`, `HintModeStoreOptions`, `HintModeStore` |
| `lanzate-shortcuts/react` | `ShortcutProvider`, `ShortcutProviderProps`, `useShortcutRegistry`, `useShortcut`, `useShortcutScope`, `UseShortcutScopeOptions`, `useShortcuts`, `UseShortcutsOptions`, `useHintMode`, `UseHintModeResult`, `usePlatform` |

| Item | Default | Breaking? |
|---|---|---|
| `scope` | `"global"` | New API, no break |
| `enabled` | `true` | idem |
| `matchBy` | `"key"` | idem |
| `enableInInputs` | `false` | idem |
| `preventDefault` | `true` | idem |
| `allowRepeat` | `false` | idem |
| `exclusive` | `false` | idem |
| Hint mode | `"bar"` | idem |
| Storage key | `"lanzate-shortcuts:hint-mode"` | idem |
| `warnings` | `"auto"` | idem |

Everything is additive over an empty package: no breaking change at `0.1.0`. `ParsedShortcut.steps` is
`readonly KeyCombo[]` from day one (length 1 in 0.x), so adding sequences later changes no type. Because `parsed`,
`KeyCombo` and `dispatch` are public, later changes to their shape are breaking changes under `0.x` rules (minor
bump, noted in the changelog).

## 4. Behavior rules

### 4.1 Key string: parse and normalize (`parseKeys`)

Grammar (case-insensitive, whitespace around `+` is trimmed):

```
shortcut = combo
combo    = (modifier "+")* key
modifier = "mod" | "ctrl" | "control" | "alt" | "option" | "opt" | "shift" | "meta" | "cmd" | "command"
key      = one printable char | named key
```

- Aliases collapse to the canonical modifier (`control` -> `ctrl`, `option`/`opt` -> `alt`, `cmd`/`command` -> `meta`).
- Named keys (canonical on the left, accepted aliases in brackets): `escape` (`esc`), `enter` (`return`), `space`,
  `tab`, `backspace`, `delete` (`del`), `arrowup` (`up`), `arrowdown` (`down`), `arrowleft` (`left`),
  `arrowright` (`right`), `home`, `end`, `pageup`, `pagedown`, `insert`, `f1` to `f24`, `plus` (the `+` key),
  `comma` (the `,` key).
- A single character key is stored lower-case. Symbols are written as the character the keycap produces: `"?"`,
  `"!"`, `"/"`, `"."`, `"["`. `+` is written `plus` and `,` is written `comma` (so `"mod+,"` is written
  `"mod+comma"`). A trailing `++` is an error whose message suggests `plus`; a bare `,` key suggests `comma`.
- Rejected with `ShortcutParseError` and a message that quotes the input: empty string, empty segment (`"mod++k"`),
  a modifier as the key (`"shift"`), duplicate modifier (`"ctrl+ctrl+k"`), `mod` combined with `ctrl` or `meta`
  (ambiguous), unknown multi-char key, and **whitespace or a bare `,` inside the key part**. Whitespace is reserved
  for sequences (`"g i"`) and `,` for alternatives; the message says "key sequences are not supported yet".
- `normalized` is `[mod,ctrl,alt,shift,meta].filter(on).join("+") + "+" + key` (key alone when no modifiers).
- `"?"` and `"shift+?"` have different `normalized` values although one key press satisfies both (4.3 rule 4). That is
  accepted; it is not reported as a conflict (section 9).
- `ShortcutParseError` is built by a function (`createShortcutParseError`, internal) that returns an `Error` with
  `name = "ShortcutParseError"`; `isShortcutParseError` checks `name`. No classes.
- Analog in the original design: none to copy; Lanzate's hand-written strings are not reused.

### 4.2 Platform, display and ARIA (`detectPlatform`, `formatShortcut`, `getKeyParts`, `getAriaKeyShortcuts`)

- `detectPlatform()`: returns `"other"` if `typeof navigator === "undefined"`. Otherwise reads
  `navigator.userAgentData?.platform || navigator.platform || navigator.userAgent` (with `||`, so an empty string
  falls through to the next source) and returns `"mac"` when it matches `/mac|iphone|ipad|ipod/i`. Pure and cheap;
  callers that render must not call it during the first hydration render (that is what `usePlatform` is for).
- `mod` resolves to `meta` on `"mac"` and `ctrl` on `"other"`. Resolution always happens at use time with an explicit
  platform, never when parsing, so parsing is platform-free and SSR-safe.
- `getKeyParts(keys, {platform})` returns display tokens in platform order.
  - Mac: `⌃` `⌥` `⇧` `⌘` then the key. Others: `Ctrl` `Alt` `Shift` `Meta` then the key.
  - Keys: single chars upper-case (`K`), `escape` -> `Esc`, `enter` -> `Enter`, `space` -> `Space`, `backspace` ->
    `Backspace`, `delete` -> `Del`, arrows -> `↑ ↓ ← →`, `plus` -> `+`, `comma` -> `,`, others capitalized (`Tab`,
    `PageUp`, `F5`).
- `formatShortcut` joins the parts: Mac with no separator (`⌘K`), others with `+` (`Ctrl+K`).
- `getAriaKeyShortcuts` returns the ARIA string with resolved names (`Meta+K`, `Control+Shift+K`, `Escape`,
  `ArrowUp`, `Space`, `Meta+,`): `ctrl` -> `Control`, single letters upper-case, in the order Control, Alt, Shift,
  Meta, key. Its second argument is `FormatOptions` (platform), the same as the other two. The `plus` key is named
  `Plus` in ARIA (as WAI-ARIA `aria-keyshortcuts` specifies, since `+` is the separator); its display stays `+`.
- Because `ShortcutEntry.parsed` is public, phase 3 components call these with `registry.getPlatform()` or the React
  `usePlatform()`.

### 4.3 Matching a key event (`matchesEvent`, internal, used by `dispatch`)

`matchesEvent` answers only "do this event's keys equal this entry's keys". Repeat handling lives in `dispatch`
(4.6), so a held key can still be swallowed. Order of checks for one entry (all pure, no DOM access except through the
event):

1. **IME, dead keys and malformed events**: never match when `event.key` is not a string (some extensions and
   autofill dispatch events without it), `event.isComposing`, `event.keyCode === 229`, or `event.key` is `"Process"`.
   When `matchBy` is `"key"`, also never match when `event.key` is `"Dead"` or `"Unidentified"`. With
   `matchBy: "code"` those two are allowed, because `event.code` is still reliable (on macOS Option+E, I, N, U and
   backtick report `Dead`, and rule 7 recommends `matchBy: "code"` for Alt shortcuts).
2. **Modifiers**. Resolve `mod` with the registry platform, then compare `ctrl`, `alt`, `meta` exactly with the event
   flags. **AltGraph**: if `event.getModifierState?.("AltGraph")` is true, the event's `ctrlKey` and `altKey` are
   treated as `false` (Windows reports AltGr as Ctrl+Alt) and `event.key` is trusted as is.
3. **Shift**: the combo's `shift` must equal `event.shiftKey`, with one exception (rule 4).
4. **Shifted symbols (decision Q1)**: when `matchBy` is `"key"`, the combo has no `shift`, the combo key is a single
   character that is not a letter and not a digit (`?`, `!`, `@`, `:`, `_`, `/`, `.` ...) and `event.key` already
   equals that character, `shiftKey` is ignored. This is why `"?"` matches on a US layout, where `?` is produced with
   Shift held. Letters, digits and named keys always compare Shift exactly. `"shift+?"` also works (exact Shift).
5. **Key, `matchBy: "key"`** (default): `event.key.toLowerCase() === combo.key` (named keys map to their `event.key`
   value: `escape` -> `Escape`, `space` -> `" "`, `plus` -> `+`, `comma` -> `,`, arrows -> `ArrowUp`, ...). Caps Lock
   changes only the case, which the lower-casing absorbs (`event.key === "K"` matches `"k"`; Shift is still read from
   `shiftKey`, not from the case).
6. **Key, `matchBy: "code"`**: the combo key is mapped to an `event.code` value (letters -> `KeyX`, digits ->
   `DigitN`, named keys -> their code, `comma` -> `Comma`, and for symbols a small table keyed by position on a US
   keyboard: `/` -> `Slash`, `.` -> `Period`, `;` -> `Semicolon`, `'` -> `Quote`, `[` -> `BracketLeft`, `]` ->
   `BracketRight`, `\` -> `Backslash`, `-` -> `Minus`, `=` -> `Equal`, `` ` `` -> `Backquote`) and compared exactly.
   `event.key` is ignored and Shift is compared exactly. A symbol that is not in the table (such as `?`) cannot be
   used with `matchBy: "code"`: `register` throws a `ShortcutParseError`-style message telling the caller to write
   the unshifted key with `shift+`. This table is used **only** for `matchBy: "code"`; `matchBy: "key"` never
   consults `event.code`.
7. **No physical-position fallback when matching by key.** Documented consequences (README, stage 8):
   - Write the symbol the person sees: `"?"`, not `"shift+/"`. `"shift+/"` fires only where `/` is produced with
     Shift held.
   - `"shift+1"` fires only where `1` is produced with Shift held (for example AZERTY); on US keyboards write `"!"`.
   - On macOS, Option changes `event.key` (`Alt+K` gives `˚`). `"alt+k"` therefore does not match with
     `matchBy: "key"`; use `matchBy: "code"` for Alt shortcuts with letters and digits. On a non-QWERTY Mac layout
     `matchBy: "code"` follows the physical position (AZERTY: the key labelled `A` has code `KeyQ`), which is the
     documented meaning of that option.
   - For any position-based shortcut on any layout, use `matchBy: "code"`.
8. **Focus** is part of whether an entry may fire (4.4) and runs after the key matches.

A mismatch on any step means "no match for this entry". Matching never mutates anything.

### 4.4 Focus rules

Run after the key matches, before the handler:

- Target element = `event.composedPath?.()[0]` when it is an element (has `nodeType === 1` and `tagName`), otherwise
  `event.target` (so it works through shadow DOM). A non-element target (`document`, `window`, `null`) is never
  editable. All checks are duck-typed, so the core does not need DOM types.
- **Editable (decision Q4)** when the element is `textarea`, `select`, an `input` with a text-like type, or has
  `isContentEditable`, or an attribute `contenteditable` other than `"false"` (checked through the attribute so DOM
  test environments work), or an ancestor that does. An `input` is text-like unless its type is one of `button`,
  `checkbox`, `radio`, `range`, `color`, `file`, `image`, `submit`, `reset` (a missing or unknown type is text-like).
  Editable and `!enableInInputs` -> skip this entry.
- **Note on the requirements.** The ✅ line in `planning/requirements.md` says shortcuts do not fire in an `input`.
  The owner chose, in the review of this plan, to narrow that to text-like inputs, so a checkbox, radio, button or
  range keeps its shortcuts. This plan does not edit `requirements.md`; this spec is the amendment, and the
  README documents the exact rule.
- **`ignoreWhenFocusWithin`**: for each selector, `element.closest(selector)` non-null -> skip this entry.
  A throwing selector (syntax error) is caught, reported once as an `invalid-selector` warning, and ignored.
- The test uses the event target, which is the focused element for keyboard events, so no `document.activeElement`
  read is needed.

### 4.5 Registering (`registry.register`) and conflicts

- Input: `keys` (parsed with `parseKeys`, so an invalid string throws at registration, in effect time in React),
  `handler`, `options`. Scope id must be a non-empty string, otherwise throws.
- Each registration gets `id` (monotonic) and `order` (monotonic). `update()` keeps both, so a re-render never
  changes who wins; only unregister + register does.
- **Same combination, same scope, both enabled -> the last registered (highest `order`) wins.** "Same
  combination" is compared on the platform-resolved signature (`mod+k` equals `ctrl+k` on `"other"` and `meta+k` on
  `"mac"`) **plus `matchBy`**. A `matchBy: "key"` entry and a `matchBy: "code"` entry for the same letters are
  different signatures: they can match one event, but that cannot be known statically, so no warning is given;
  dispatch still picks the highest `order` deterministically.
- **Warning**: whenever a registration or an update (including `update({ enabled: true })` or a scope change by
  re-registering) makes two enabled entries conflict, one warning is emitted per (scope, resolved signature, pair of
  ids), never repeated:
  `[lanzate-shortcuts] "mod+k" in scope "global" is registered twice: "Open search" (#3) and "Search" (#7). The last one registered wins.`
  Entries without a label are named by their `keys`. In production (see 4.9) nothing is printed.
- A disabled entry never conflicts, never matches, and is absent from `getActiveShortcuts()`; it stays in
  `getShortcuts()`.
- Unregistering the winner makes the previous one win again (matching is computed from the live entries at event
  time, nothing is cached across events).
- `update(patch)` compares the new entry with the current one field by field; when nothing differs it returns without
  creating a new entry and without notifying (so a mount that registers and then runs a no-op update notifies once).
- Nearest existing analog: none in the repo. Behavior replaces the `if (!isInX) return` checks described in
  `agent-os/plan.md` ("Audit").

### 4.6 Scope stack, exclusive scopes and dispatch (`pushScope`, `getActiveScopes`, `dispatch`)

- The stack is an array of `{ token, scope, exclusive }`. `GLOBAL_SCOPE` is implicit at the bottom and cannot be
  popped. Pushing `"global"` explicitly is allowed and harmless.
- `pushScope` returns a pop function bound to its own token, so pushing the same id twice and popping in any
  order is correct (React StrictMode double effects included). Popping twice is a no-op.
- **Reachable scopes (decision Q2).** Walk the stack top to bottom, then `GLOBAL_SCOPE`. The walk **stops after the
  topmost exclusive scope**: that scope is the last one reachable, and everything below it (including global) is
  not. `pushScope("modal", { exclusive: true })` is how a modal blocks page shortcuts; this replaces the old
  `modalDepth` and `if (!isInX)` checks. An exclusive scope that is not on top still cuts what is below it. `getActiveScopes()`
  returns exactly this reachable list, without duplicates.
- `dispatch(event)`: for each reachable scope, top first:
  1. collect the enabled entries of that scope whose keys match (4.3) and whose focus rules pass (4.4);
  2. if there are none, continue downward (fall through);
  3. otherwise take the highest `order` (the winner):
     - if `event.repeat && !winner.allowRepeat`: call `event.preventDefault()` when `winner.preventDefault`, do not
       run the handler, return `true` (the held key is consumed, so the browser action does not repeat, but the
       handler runs once);
     - else call `event.preventDefault()` when `winner.preventDefault`, then `handler(event, winner)` and return `true`.
  Return `false` when nothing matched in any reachable scope. Exclusivity needs no extra step: unreachable scopes are
  simply never visited, and an event that matches nothing in an exclusive scope falls to `false`, so it reaches the
  browser.
- `preventDefault` is called **before** the handler, so a handler may inspect `event.defaultPrevented`.
- A shortcut whose scope is not reachable is inactive. Scope ids are free strings; the library gives no meaning
  to names other than `"global"`.
- Handler errors are not caught: they surface as an uncaught error in the listener, and the registry state stays
  consistent (the winner was selected before the call). The next event dispatches normally.
- Re-entrancy: handlers may register, unregister (themselves or others), or push/pop scopes. `dispatch` selects the
  winner before calling it and holds no iterator over live state, so this is safe.

### 4.7 Shared document listener (`listener.ts`, internal)

- Exactly one `keydown` listener on `document` for the whole page, bubble phase (not capture), shared by every
  registry. Bubble phase lets a component handle a key itself with `stopPropagation()` or `preventDefault()`.
  The listener ignores events with `defaultPrevented === true` for that reason.
- State lives on `globalThis[Symbol.for("lanzate-shortcuts/listener/v1")]` as `{ dispatchers: Set<(e) => boolean>, listener }`,
  so duplicate copies of the library (ESM and CJS, two tsup entries, HMR) still share one listener. The key carries a
  version: if the shape of this state ever changes, the key becomes `.../v2`, so two different installed versions never
  read each other's state with the wrong shape (they simply stop sharing).
- A registry calls `attach(dispatch)` when its **first** shortcut is registered and the returned detach when its
  **last** one is unregistered (or on `dispose`). The `document` listener is added when the first dispatcher
  attaches and removed when the last one detaches. Nothing is attached at import time.
- On each event the listener loops over dispatchers in attach order and stops at the first that returns `true`.
  This is what lets several apps or an isolated registry coexist on one page without double handling.
- No `document` (SSR, tests without DOM): `attach` stores the dispatcher but adds no listener, and
  `typeof document` is checked at attach time, not at import time. If `document` appears later, the next `attach`
  call adds it.
- Key-up is not listened to.

### 4.8 Hint mode store (`createHintModeStore`)

- Initial state: `defaultMode` (default `"bar"`), `hydrated = false`. `getServerMode()` always returns the default.
- `hydrate()`: if not hydrated, reads `storage.get(storageKey)` in try/catch; a value that passes `isHintMode`
  replaces the mode and notifies; anything else (null, garbage, throw) keeps the default. Sets `hydrated = true`
  either way.
- `setMode(mode)`: validates (`isHintMode`, otherwise throws a `TypeError`-style `Error`), sets `hydrated = true`
  (so a later `hydrate()` cannot overwrite the user's choice), writes `storage.set` in try/catch, notifies only if the
  value changed. If the write throws (private mode, quota) the mode stays in memory and nothing else happens.
- Value stored as the bare string (`"inline"`), not JSON.
- `createLocalStorageAdapter()`: reads `globalThis.localStorage` lazily inside each call, in try/catch (accessing it
  can throw in sandboxed iframes); returns `null` / no-ops when unavailable.
- `createMemoryStorage()`: `Map` backed, used for tests and as the explicit non-persistent option.
- Nearest analog: the persisted store in the original project; its SSR hazard is exactly what `hydrate()`-after-mount
  fixes. No code reused.

### 4.9 Dev-only warnings (`warnings.ts`)

- `warnings: true` / `false` forces the behavior. `"auto"` (default) calls `isDevelopment()`. The expression is the
  **literal** `process.env.NODE_ENV`, so Vite (`define`), webpack (`DefinePlugin`), Next and esbuild replace it at the
  consumer's build time, while Node and Bun read it at runtime. A local declaration keeps `"types": []` compiling:

```ts
declare const process: { env: { NODE_ENV?: string } };

function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false; // no `process` at all (browser without a bundler replacement): stay silent
  }
}
```

  Do not rewrite it with optional chaining (`process?.env?.NODE_ENV`): bundlers match the exact member expression and
  would not replace it. The declaration is module-local and does not appear in the published `.d.ts`. tsup does not
  rewrite it, so the shipped file keeps the literal.
- Output goes through `onWarning` or `globalThis.console?.warn`. Nothing is printed when warnings are off.
- Not a build-time constant for the library itself, but consumer bundlers fold `process.env.NODE_ENV` and drop the
  warning branches in production. Verified by hand on Vite and Next in the stage 4 manual check. Confirmed by the owner (Q3,
  section 11).

### 4.10 Registry listing and subscription

- `getShortcuts()` and `getActiveShortcuts()` return **cached immutable arrays** rebuilt only after a mutation (a
  `version` counter invalidates the cache). That is what makes `useSyncExternalStore` safe: same snapshot instance
  until something changes.
- **`getActiveShortcuts()` (finding 7).** Build it by walking the reachable scopes (4.6) top first. Inside a scope,
  entries are ordered by `order` descending. An entry is **shadowed**, and left out, when an earlier entry in that
  walk has the same resolved signature and the same `matchBy` and *covers* it. An earlier entry `H` covers a later
  entry `L` when `H` has no `ignoreWhenFocusWithin` and (`H.enableInInputs` or `!L.enableInInputs`). The coverage test
  exists because dispatch falls through when a higher entry fails its focus rules (for example a checkbox-less
  `<input>`): a lower entry that can still fire there must stay listed. Disabled entries and entries in unreachable
  scopes are never listed. Focus rules that depend on the current target cannot be evaluated here, so the list is the
  set that can fire for *some* focus.
- `subscribe` listeners are called synchronously, once per mutation, after state is consistent. A listener that
  unsubscribes during notification is handled by iterating a copy.
- `getLabel(entry)` applies `resolveLabel` (when set) to `entry.label`; returns `undefined` for unlabeled entries.
- `dispose()` unregisters everything, clears the stack, detaches from the listener and clears subscribers.

### 4.11 React: `useShortcut`

- Input: `keys`, `handler`, `options` (all of `ShortcutOptions`).
- Registers in a `useEffect` (never during render, so SSR registers nothing). Keeps the latest `handler` in a ref
  (updated in an effect) and registers a stable wrapper that calls `ref.current`, so a new handler each render does
  not re-register.
- Effect 1 deps: `[registry, keys, scope, matchBy]`: register and keep the handle in a ref; cleanup unregisters.
  Effect 2 (runs when option values change): `handle.update(rest)` for `label`,
  `enabled`, `matchBy`, `enableInInputs`, `ignoreWhenFocusWithin`, `preventDefault`, `allowRepeat`.
  `ignoreWhenFocusWithin` arrays are compared by joined value, not identity, to avoid update storms. Because
  `update` is a no-op when nothing changed (4.5), the first run of Effect 2 right after Effect 1 does not notify.
- **Order and who wins.** Effects run children first, so inside one scope the shortcut registered by the deeper
  component gets the lower `order`, and a parent registering the same combination wins ("last registered wins"
  follows mount order). A change of `keys`, `scope` or `matchBy` re-registers and gives a new, higher `order`, which
  can flip the winner between two live components. This is documented in the README and tested; use different
  scopes when two components need the same combination.
- Unmount mid-press: cleanup unregisters synchronously; a later `keydown` cannot reach the handler because matching
  reads live entries. A handler already executing finishes normally.
- Invalid `keys` throws from the effect (a programmer error, surfaced by the nearest error boundary), with the
  `ShortcutParseError` message. The owner confirmed throwing (Q5, section 11).
- Registry comes from `useShortcutRegistry()`.
- **Known behavior: a throwing registry subscriber.** `register` stores the entry before it notifies subscribers. If a subscriber (user code, for example a `useSyncExternalStore` listener or a custom `subscribe`) throws, `register` throws after the entry exists, so the effect fails without a handle to unregister and the entry stays active (a ghost entry). The hook adds no guard: the throw comes from user code. The hint mode store follows the same rule (verified in `hint-mode-store.ts` and its test): the state is committed first (`setMode` writes storage and sets the mode, `hydrate` sets `hydrated` and the mode), then listeners are called from a copy of the `Set`; a throwing listener stops the ones after it and the error propagates to the caller, with the new mode kept. The store has no handle, so it has no equivalent of the ghost entry. Fix the subscriber.
- Closest existing analog for the ref-latest-handler pattern: `useEffectEvent`-style patterns in React docs; the repo
  has no hook yet.

### 4.12 React: `useShortcutScope`

- Effect with deps `[registry, scope, exclusive, active ?? true]`: when active, `pop = registry.pushScope(scope, {exclusive})`;
  cleanup calls `pop`. Safe under StrictMode (push, pop, push). A modal calls
  `useShortcutScope("modal", { exclusive: true })` and registers its own shortcuts in scope `"modal"`.

### 4.13 React: `useShortcuts`, `useHintMode`, `usePlatform`, provider

- `useShortcuts({activeOnly})`: `useSyncExternalStore(registry.subscribe, getSnapshot, () => EMPTY)` where `EMPTY` is
  a module-level frozen array (stable server snapshot). Default is `activeOnly: true`, because bars and hints want the
  active set (T10).
- `useHintMode()`: `useSyncExternalStore(store.subscribe, store.getMode, store.getServerMode)`, plus
  `useEffect(() => store.hydrate(), [store])`. The hydration render uses the server snapshot (the default) on both
  sides, then the effect reads storage and, if different, triggers a normal re-render.
- `usePlatform()`: `useSyncExternalStore(noopSubscribe, () => registry.getPlatform(), () => "other")`. Hydration uses
  `"other"`; the client then re-renders with the real value. This avoids a Mac-only mismatch for `⌘` vs `Ctrl`.
- `ShortcutProvider` renders only a context provider; no DOM element, no `data-*`. `useShortcutRegistry()` returns
  the context value or `getDefaultShortcutRegistry()`.
- Two React roots on one page share the default registry and the one document listener; unmounting one root removes
  only its own shortcuts.

## 5. Changes to existing code

| File | Change | Why / what could break |
|---|---|---|
| `src/core/index.ts` | Replace `export {}` with named exports of the API in 3.1 / 3.4 (`export { x } from "./x"`, `export type {...}` for types, required by `verbatimModuleSyntax`) | Only public surface. Nothing imports it yet. `core-env.test.ts` keeps working because modules have no import-time side effects |
| `src/react/index.ts` | Replace `export {}` with the exports in 3.2 | `"use client"` banner is added by tsup, not in source |
| `src/core/<topic>/` (new) | See task list; one concern per file, kebab-case. Topic folders: `keys/` (parser, formatter, platform, matcher, focus), `registry/` (registry, scope stack, conflicts, active shortcuts, warnings, listener, default registry) and `hint-mode/` (store, storage). Each topic has its own `types/` and `constants/` folders, one file per concept; logic files hold only functions. Registry is split from the start into `registry.ts`, `conflicts.ts` and `active-shortcuts.ts` so no file passes about 300 lines | ESLint blocks React imports in `src/core` |
| `src/react/*.ts(x)` (new) | Hooks and provider; same rule: a `src/react/types/` folder (and `constants/` if needed) for interfaces and types | Imports core through relative paths (`../core`) |
| `package.json` | Add script `"test:dist": "bun run build && bun test tests/dist"` (stage 6). No dependency, no `exports` change | The dist test is skipped by plain `bun test` when `dist/` is absent |
| `tests/dist/shared-core.test.ts` (new) | Dist-level test, see section 10 | Only reads `dist/` |
| `README.md`, `README.es.md` | "Core API" section in the last stage, including: the default registry cannot be configured (use `createShortcutRegistry` + `ShortcutProvider` for `resolveLabel`, `hintMode.storageKey`, `storage`, `warnings`, `platform`), the matching consequences of 4.3 rule 7, the text-like input rule, effect order | Docs stay in sync (both languages) |
| `tsup.config.ts` | None expected. **Concrete fallback**, used only if the dist-level test fails: keep the two configs and the react banner; in the react config add an esbuild plugin whose `onResolve` marks every import that resolves to `src/core` as `{ path: "lanzate-shortcuts", external: true }`, and add `"lanzate-shortcuts"` to `external`. The react bundle then does `import ... from "lanzate-shortcuts"` and resolves the same single core module through the package's own `exports` map. `treeshake` stays off. Verify with `bun run build`, `bun run check:package` (publint and attw) and the dist test. The type build must keep core types from `../core`, so check the `.d.ts` output too | A single shared chunk is rejected: the `"use client"` banner is per config and would land on core chunks, which must stay server-importable |
| `eslint.config.js` | None | |

Paths that touch the same registry/store/option: there is exactly one writer of the listener state
(`listener.ts`), one writer of the stack and entries (`registry.ts`), one writer of the mode (`hint-mode-store.ts`),
and the React hooks only call those public methods. No second path exists. `dispatch` is the only place that decides
what fires, whether it is called by the document listener or by a caller.

## 6. UI and styling

No components or styling in this work. Provisions for phase 3:

- Hints read `getActiveShortcuts()` (which already excludes unreachable and shadowed entries), `getKeyParts` and
  `getAriaKeyShortcuts`.
- `disabled` mode: the hint components render `null` when `useHintMode()` returns `"disabled"`; the core has no DOM,
  so it leaves nothing in the DOM by construction. `ShortcutProvider` renders no element.
- Empty state: `getActiveShortcuts()` returns an empty frozen array; `useShortcuts()` returns the same stable empty
  array on the server.

## 7. Accessibility

- Core provides `getAriaKeyShortcuts` (ARIA `aria-keyshortcuts` value) and `getKeyParts` (so phase 3 renders each
  part in its own `<kbd>` inside an outer `<kbd>` or `<span>`).
- Shortcuts never fire while typing in text-like fields (4.4), which protects screen reader and speech-input users, and
  IME composition is ignored.
- Keyboard-only use: shortcuts are keyboard-only by definition; `preventDefault` default `true` can steal browser
  keys (for example `mod+f`) and also swallows held-key repeats of a matched shortcut; documented, with the
  per-shortcut opt-out.
- `disabled` removes hints, not shortcuts. Whether `disabled` should also turn shortcuts off is a phase 3
  product question, not decided here (see section 13).
- Contrast and visuals: phase 3.

## 8. SSR, hydration and persistence

| Piece | Server | Client |
|---|---|---|
| Core import | No side effects, no DOM access (`core-env.test.ts`) | Same |
| `register` in core | Works, stores entries, no listener (no `document`) | Adds the shared listener on first registration |
| `useShortcut` | Registers nothing (effects do not run) | Registers in an effect |
| `useShortcuts` | Server snapshot: stable empty array | Real snapshot after mount |
| `useHintMode` | Default (`bar`) | First render default, `hydrate()` in an effect, then re-render if stored mode differs |
| `usePlatform` | `"other"` | `"other"` in hydration render, then detected value |
| Default registry | Process-global: **on a server it is shared across requests**. It only holds entries registered by effects (never run on the server), so it stays empty. Apps that register on the server (non-React) must use `createShortcutRegistry()` per request |
| Storage | `createLocalStorageAdapter()` is lazy and never throws | Swappable through `hintMode.storage`; unavailable storage degrades to memory |

Process-global singletons (`Symbol.for` keys on `globalThis`) are used for the default registry
(`lanzate-shortcuts/default-registry/v1`) and the document listener (`lanzate-shortcuts/listener/v1`) so duplicate
bundles share one of each, and so incompatible versions do not touch each other's state (section 4.7, tsup note in
section 2).

## 9. Edge cases

| Case | What happens | Where |
|---|---|---|
| Duplicate registration, same scope | Last registered wins; one dev warning naming both | 4.5, `conflicts.ts`, `warnings.ts` |
| Update makes a conflict (`update({enabled:true})`) | Same warning, once | 4.5 |
| `matchBy: "key"` and `"code"` for the same letters | Different signatures: no warning; highest `order` wins at dispatch | 4.5 |
| Same combination, different scopes | Not a conflict; innermost scope wins; the lower one is left out of `getActiveShortcuts()` | 4.6, 4.10 |
| `"mod+k"` and `"ctrl+k"` on a non-Mac | Conflict (resolved signature equal) | 4.5 |
| Key repeat (holding a key) of a matched shortcut | Handler runs once; repeats still call `preventDefault()` (when enabled) and return `true`; `allowRepeat` runs the handler each time | 4.6 |
| Key repeat of a key that matches nothing | Not consumed | 4.6 |
| Unmount mid-press | Cleanup unregisters; later events cannot reach the handler | 4.11 |
| Handler registers/unregisters during dispatch (including unregistering another shortcut) | Winner picked before the call; safe | 4.6 |
| Handler throws | Error surfaces from the listener; registry stays usable; next event works | 4.6 |
| Several providers / several registries | Each has its own entries and stack; one shared listener tries each in attach order and stops at the first that consumed | 4.7 |
| Two React roots on one page | One listener; each root removes only its own shortcuts | 4.13 |
| Registry with no shortcuts | Not attached to the listener | 4.7 |
| Modal open (`exclusive` scope) | Page shortcuts below it do not fire and are not listed; a key matching nothing in the modal reaches the browser | 4.6, 4.10 |
| Exclusive scope not on top | Still cuts everything below it | 4.6 |
| Non-QWERTY (AZERTY, QWERTZ, Dvorak) | Default `matchBy: "key"` follows the keycap; `matchBy: "code"` follows position; no cross-layout guessing | 4.3 |
| Shifted symbol (`"?"` on US) | Shift ignored for a single non-letter, non-digit key whose `event.key` equals the token | 4.3 rule 4 |
| `"shift+/"` on US | Does not match (`event.key` is `?`); write `"?"` or use `matchBy: "code"` | 4.3 rule 7 |
| `"?"` and `"shift+?"` registered together | Both match one press; different `normalized`, so no warning; highest `order` wins | 4.1, 4.6 |
| Caps Lock on (`event.key` `"K"`) | Matches `"k"`; Shift read from `shiftKey` | 4.3 rule 5 |
| macOS Option changes `event.key` | `matchBy: "key"` does not match `"alt+k"`; documented: use `matchBy: "code"` | 4.3 rule 7 |
| AltGr on Windows (Ctrl+Alt) | `ctrlKey`/`altKey` ignored when AltGraph is active | 4.3 rule 2 |
| IME composition | Never match | 4.3 rule 1 |
| Dead or unknown `event.key` | Never matches with `matchBy: "key"`; allowed with `matchBy: "code"` (macOS Alt+letter) | 4.3 rule 1 |
| Typing in text-like input, textarea, select, contenteditable | Skipped unless `enableInInputs` | 4.4 |
| Focus on checkbox, radio, button, range, ... | Shortcuts fire | 4.4 (Q4) |
| Focus inside shadow DOM | `composedPath()[0]` is used | 4.4 |
| Invalid `ignoreWhenFocusWithin` selector | Caught, one warning, ignored | 4.4 |
| Invalid key string / `"mod+,"` | `parseKeys` throws `ShortcutParseError` at registration (the message suggests `comma`) | 4.1 |
| Key sequence string (`"g i"`) | Throws with "key sequences are not supported yet" | 4.1 |
| `event.defaultPrevented` already true | Listener skips (a component already handled it) | 4.7 |
| Two installed versions of the package | Different `Symbol.for` version keys only if the shape changed; same shape shares one listener | 4.7, 8 |
| Storage unavailable / throws | Mode lives in memory | 4.8 |
| Stored mode is garbage | Ignored, default kept | 4.8 |
| `setMode` before `hydrate` | Stored choice is not overwritten later | 4.8 |
| React StrictMode double effects | Register/unregister/register and push/pop/push are balanced | 4.11, 4.12 |
| Handler changes every render | Wrapper ref; no re-registration, order preserved | 4.11 |
| `keys` or `scope` changes on a live component | Re-registers with a new `order`; can flip the winner | 4.11 |
| Registration followed by a no-op `update` | One notification, not two | 4.5, 4.11 |
| Same scope pushed twice | Independent tokens; each pop removes its own | 4.6 |
| `dispose()` then reuse | Registry works again from empty (re-attaches on next register) | 4.10 |

## 10. Tests

Run with `bun test`; core tests import no DOM (so they prove the SSR-safe path); tests that need `document` import
`setupDom` and `cleanupDom` from `tests/dom.ts` and call `beforeAll(setupDom)` and `afterAll(cleanupDom)` (so `core-env.test.ts` never sees a leftover
DOM). Events in core tests are plain objects that satisfy `ShortcutKeyEvent` (helper `tests/helpers/key-event.ts`);
integration tests also use real `KeyboardEvent`s from the DOM test environment.

| Stage | Tests (written by `feature-tester`) |
|---|---|
| 1 keys | `tests/core/keys/parse-keys.test.ts`: aliases, case, whitespace, canonical order, every rejection, sequence message, `plus`, `comma`, `"mod+,"` (rejected with the hint), `"mod+comma"`, `"mod+plus"`, `"mod+."`, `"mod+["`, `"?"`, `"shift+/"`, `"shift+1"`, `isShortcutParseError`; `tests/core/keys/format-keys.test.ts`: Mac vs other parts, joins, `mod` resolution, ARIA strings (including `comma`), `detectPlatform` with a stubbed `navigator` including an empty `userAgentData.platform` falling back to `navigator.platform` |
| 2 matcher | `tests/core/keys/match-event.test.ts`: `"?"` matches on US (`key "?"`, shift true), AZERTY and QWERTZ; `"!"`; `"shift+/"` does **not** match on US and does match on a layout where `key` is `/` with Shift; `"shift+1"` matches on AZERTY and not on US; digit row AZERTY and `y/z` QWERTZ with `key` vs `code`; Dvorak; Caps Lock (`key "K"`); `matchBy: "code"` with a symbol table entry, and a clear error for a symbol outside it; macOS: `"alt+k"` with `matchBy: "key"` does not match `˚`, `matchBy: "code"` does; AZERTY on Mac `matchBy: "code"` (`Alt+A` has `code KeyQ`); AltGraph; IME (`isComposing`, 229, `Dead`); `mod` per platform. `tests/core/keys/focus.test.ts` (DOM): text/search/number/password inputs block, checkbox/radio/button/range do not, textarea/select/contenteditable block, `enableInInputs`, `ignoreWhenFocusWithin`, bad selector, shadow DOM |
| 3 hint mode | `tests/core/hint-mode/hint-mode-store.test.ts`: default, hydrate, garbage value, throwing storage, `setMode` before `hydrate`, swappable storage, notifications, server mode, custom key |
| 4 registry | `tests/core/registry/registry-*.test.ts`: register/unregister/update, last wins, order kept on update, no-op update does not notify, warning once with both names, warning when `update({enabled:true})` creates a conflict, no warning for `key` vs `code` versions (highest `order` wins), silent when `warnings:false`, disabled entries, listing and cached snapshots, subscribe, `resolveLabel`, `dispose`, `getDefaultShortcutRegistry` identity, handler that unregisters another shortcut, handler that throws leaves the registry usable, **repeat**: a held matched shortcut calls `preventDefault` without running the handler, `allowRepeat` runs it, a non-matching repeat is not consumed. `tests/core/registry/scope-stack.test.ts`: fall-through, nested, same scope twice, global unpoppable, **exclusive** with a match, exclusive without a match (returns `false`), exclusive not on top, exclusive popped twice (StrictMode order), `getActiveScopes` reflecting it. `tests/core/registry/active-shortcuts.test.ts`: same combination in two scopes lists only the higher one; exclusive hides lower scopes; coverage rule (`ignoreWhenFocusWithin`, `enableInInputs`) keeps the lower entry listed; disabled excluded. `tests/core/registry/dev-detection.test.ts`: `isDevelopment` with `NODE_ENV` set to `development`, `production`, unset, and `process` removed from `globalThis` |
| 5 listener | `tests/core/registry/listener.test.ts` (DOM): one `document` listener for many registries, attach on first/detach on last, first consumer wins across registries, `defaultPrevented` skipped, `preventDefault` default and opt-out, repeat still prevented, no listener without `document`, a real `KeyboardEvent` end to end |
| 6 shared build | `tests/dist/shared-core.test.ts` (reads `dist/`, skipped when absent, run by `bun run test:dist`): the ESM core and the ESM react entry see **the same** default registry (`useShortcutRegistry()` rendered with `renderToString` equals `getDefaultShortcutRegistry()` from `dist/core`); creating registries from each entry and registering one shortcut in each adds **one** `keydown` listener (counted on `document.addEventListener`); the CJS core and the ESM core also share it (`Symbol.for("lanzate-shortcuts/listener/v1")`); `dist/react/index.js` starts with `"use client"` and `dist/core` does not. Plus `tests/react/registry-context.test.tsx`: provider isolation, default fallback |
| 7 React registration | `tests/react/use-shortcut.test.tsx` (DOM, Testing Library): register on mount, unregister on unmount, latest handler without re-registering, option updates, StrictMode, unmount mid-press, scope hook with modal-like **exclusive** behavior, nested components (children register before parents, so the parent wins the same combination; changing `keys` re-registers and can flip the winner), registration plus no-op update notifies once, invalid keys error, two React roots on one page (one listener, unmount of one keeps the other) |
| 8 React state | `tests/react/use-shortcuts.test.tsx`, `use-hint-mode.test.tsx`, `use-platform.test.tsx`: stable snapshots, activeOnly, re-render on registry change, **`renderToString` equals the first client render** (no mismatch) for mode and platform, a **`hydrateRoot` test with an `onRecoverableError` collector** proving no hydration error (a `console.error` spy cannot see hydration errors under Bun), storage read after mount, `disabled` persisted |

Must keep passing: `tests/core-env.test.ts`, `tests/smoke.test.ts`. Also run `bun run typecheck`, `bun run lint` in
every stage and `bun run build`, `bun run check:package` from stage 6 on (the barrels change every stage, so also
run `build` when a stage touches them).

## 11. Technical decisions

| # | Decision | |
|---|---|---|
| T1 | Option names: `label`, `scope`, `enabled`, `matchBy: "key" \| "code"`, `enableInInputs`, `ignoreWhenFocusWithin`, `preventDefault`, `allowRepeat`. `matchBy` instead of a boolean `useCode` so a third mode can be added later | ✅ |
| T2 | `label` is optional (unlabeled shortcuts register and match but have no hint text) | ✅ owner decision (answered 2026-12-04), see Q6 |
| T3 | `register` returns a handle with `update`; `keys` are immutable per registration; `update` is a no-op when nothing changed | ✅ keeps `order` stable across re-renders |
| T4 | Custom `ShortcutKeyEvent` structural type instead of `KeyboardEvent`, with `target: unknown` and no DOM types, so the core compiles on Node-only `lib` | ✅ |
| T5 | `dispatch` and `ShortcutKeyEvent` are public (owner decision) | ✅ |
| T6 | Hint mode store is a separate factory composed by the registry (`registry.hintMode`), isolated per registry | ✅ |
| T7 | `ShortcutProvider` requires a `registry` prop; with no provider the default registry is used, which cannot be configured (README says so) | ✅ |
| T8 | Process-global singletons through versioned `Symbol.for` keys (`.../v1`) for the default registry and the listener | ✅ protects against duplicate bundles and mixed versions |
| T9 | Listener is bubble phase and skips `defaultPrevented` events | ✅ components can handle keys first |
| T10 | `useShortcuts` defaults to `activeOnly: true` | ✅ bars want the active set |
| T11 | Parsing is platform-free; `mod` resolves at use time with an explicit platform | ✅ SSR-safe |
| T12 | `+` is written `plus`, `,` is written `comma`; whitespace and a bare `,` reserved for sequences/alternatives | ✅ format stays extensible |
| T13 | No `priority` option in 0.x: order is scope depth, then registration order (matches requirements) | ✅ |
| T14 | Every export in 3.4 is public in `0.1.0`: `dispatch`, `ShortcutKeyEvent`, `formatShortcut`, `parsed`, `KeyCombo`, `ParsedShortcut`, `ShortcutPatch`, `HINT_MODES`, `isHintMode`, `createMemoryStorage`, `GLOBAL_SCOPE`, `isShortcutParseError` and the rest | ✅ owner decision |
| T15 | `ParsedShortcut.steps` is `readonly KeyCombo[]` now (length 1 in 0.x) | ✅ owner decision, review finding 5 |
| T16 | Key repeat of a matched shortcut without `allowRepeat` is consumed (`preventDefault`, no handler) | ✅ finding 10 |
| T17 | Optional options typed `?: T \| undefined`; `undefined` means default | ✅ finding 13 |
| T18 | Versioned `Symbol.for` keys, a dist-level test, and a concrete tsup fallback (section 5) | ✅ finding 11 |
| T19 | No Alt fallback by `event.code` when matching by key; Alt shortcuts with letters or digits use `matchBy: "code"` (finding 4) | ✅ owner decision (answered 2026-12-04); follows the Q1 principle |
| Q1 | Shifted symbols: no physical-position fallback. People register the symbol itself (`"?"`, `"!"`). For a single non-letter, non-digit key without `shift` in the combo, `shiftKey` is incidental. `matchBy: "code"` is the documented way to match by position. Added `comma`; dropped the Mac Alt fallback | ✅ owner decision |
| Q2 | Modals: `pushScope(scope, { exclusive: true })` stops fall-through; `getActiveShortcuts` and `getActiveScopes` reflect it and hide shadowed same-combination shortcuts | ✅ owner decision |
| Q3 | Dev detection: literal `process.env.NODE_ENV` guarded by try/catch with a module-local `declare const process`, plus the `warnings` option (4.9) | ✅ owner decision (answered 2026-12-04) |
| Q4 | Only text-like inputs block shortcuts; checkbox, radio, button, range, color, file, image, submit and reset do not. Textarea, select and contenteditable still block. This deliberately overrides the literal ✅ wording in `requirements.md`; that file is not edited by this plan (section 4.4 note) | ✅ owner decision |
| Q5 | Invalid `keys` in `useShortcut`: Option A, throw from the effect (as written); Option B, dev warning and skip the registration. Chosen: A (a typo fails loudly at first render; `register` throws either way) | ✅ owner decision (answered 2026-12-04) |
| Q6 | `label` optional (see T2) | ✅ owner decision (answered 2026-12-04). Flagging unlabeled entries is left to phase 3 components, no core warning |

### Open questions

None pending. T19, Q3, Q5 and Q6 were answered by the owner on 2026-12-04 and are recorded above.

## 12. Coordination with the plan

- Phase 2 of `agent-os/plan.md` ("Headless core + tests"); scope item "core (`useShortcut`, registry, scopes, mode
  store)" of `0.1.0`. Decision C3 (small custom engine, tested with non-QWERTY layouts, IME, focus) is implemented here.
- Semver: first API of the package; additive over `0.0.0`. Ships at `0.1.0` with the rest of phase 3. The public
  surface is the whole of 3.4 (owner decision T14).
- Packaging: no change to `exports` or `peerDependencies`; no runtime dependency; one new script (`test:dist`).
  `src/react` imports `../core` (bundled into the react entry, with the fallback in section 5 if the dist-level test
  fails). Bundle size: target under 4 kB gzip for the core, checked informally at the end of stage 6 (no budget tool
  yet).
- Privacy list: nothing from it appears in this plan. Labels in tests and docs are invented ("Open search",
  "Save draft"). No Lanzate code, routes, names or data are used.

## 13. Out of scope

- Visual components, themes, `theme.css`, tokens (phase 3).
- Key sequences (`"g i"`), alternatives (`"a, b"`), help dialog, demo site, shadcn registry, Vue/Svelte.
- Priority option, cross-tab `storage` event sync, `role="textbox"` detection, `keyup` handling.
- Whether `disabled` hint mode also disables shortcuts (it only hides hints; revisit in phase 3).
- A server-side per-request registry helper.
- A `configureDefaultRegistry` function (the default registry stays non-configurable; see T7).
- Physical-position fallbacks when matching by key.

## Changes from review 1

| Finding | Resolution |
|---|---|
| 1 shift compared exactly (blocking) | Fixed: rule 4 of 4.3 ignores `shiftKey` for a single non-letter, non-digit key whose `event.key` equals the token; letters, digits and named keys stay exact; tests listed for `"?"`, `"!"`, `"shift+/"`, `"shift+1"` on US, AZERTY, QWERTZ (stage 2) |
| 2 physical fallback on wrong key | Removed rule 6 and the US table from the key path; the table remains only for `matchBy: "code"` (4.3 rule 6, 7) |
| 3 `,` unwritable | Added `comma` named key; `"mod+,"` is rejected with a message that suggests `comma`; parse tests added |
| 4 Mac Alt fallback | Dropped; Alt shortcuts with letters or digits use `matchBy: "code"`; AZERTY-on-Mac test added; item 1 of Open questions |
| 5 `steps` tuple | Now `readonly KeyCombo[]` (T15); `parsed` and `KeyCombo` stay public by owner decision |
| 6 dev detection | Literal `process.env.NODE_ENV` in try/catch with a local `declare const process` (4.9); Q3 confirmed; Vite and Next check in the stage 4 manual check |
| 7 `getActiveShortcuts` | Reflects reachable scopes, shadowing and exclusivity, with a coverage rule for focus options (4.10); tests added |
| 8 `exclusive` before decision | Q2 is now answered (✅), so `exclusive` stays in stage 4; tests for exclusive with and without a match, popped by StrictMode order, and under a non-top scope |
| 9 Q1/Q4 preconditions | Q1 and Q4 answered; stage 2 states them as recorded preconditions; the Q4 override of the ✅ wording is noted in 4.4 and in Q4, and `requirements.md` is not edited |
| 10 repeat | A matched held key still calls `preventDefault` (when enabled) and returns `true` without running the handler (4.6, T16); test added |
| 11 tsup and `Symbol.for` | Versioned keys (`/v1`), a dist-level test in the new stage 6 (shared default registry, one listener, ESM and CJS), and a concrete plugin-based fallback (section 5); the build work has its own stage |
| 12 default registry not configurable | Stated in the `getDefaultShortcutRegistry` doc comment, T7, section 5 and the stage 8 README task |
| 13 optional typing, `EventTarget`, `stopPropagation` | `?: T \| undefined` everywhere (T17); `target: unknown` with duck typing (T4); optional `stopPropagation` added to `ShortcutKeyEvent` |
| 14 public surface | Owner decided to expose everything (T14); all exports are listed in 3.4 and documented as public; `isShortcutParseError` and the `ShortcutParseError` type are now listed in 3.1 |
| 15 missing tests | Added to section 10: repeat prevents default, Caps Lock, unregister inside a handler, throwing handler, `update({enabled:true})` conflict, `matchBy` difference, effect ordering and winner flip, no-op update notification count, `hydrateRoot` with a `console.error` spy, two React roots |
| 16 small points | `||` fallback in `detectPlatform` (4.2); invalid keys in the hook kept as throw (Q5 confirmed); build work moved to its own stage 6; registry split into `registry.ts`, `conflicts.ts`, `active-shortcuts.ts` from the start |
| 17 checks that passed | No change |
| Questions 1 to 6 | Q1, Q2, Q4 and the public-API question answered by the owner and recorded; Q3 and `label` optional answered later (2026-12-04) |

## What changed during implementation

- Stage 3: `HINT_MODES`, `isHintMode` and the types are in their own files (`constants/`, `is-hint-mode.ts`, `types/`) instead of `hint-mode-store.ts`, to follow the layout convention. Public names and behavior are unchanged.
- Stage 4: the registry is split into `registry.ts`, `dispatch.ts`, `entries.ts`, `conflicts.ts`, `active-shortcuts.ts`, `scope-stack.ts`, `scope-id.ts`, `versioned-cache.ts`, `warnings.ts` and `default-registry.ts`, with types and constants in `registry/types/` and `registry/constants/`. `createShortcutRegistry` wraps an internal `createRegistryWithHooks(options, hooks)` (`onFirstRegister` / `onEmpty`) that stage 5 uses to attach to the listener; the public signature is unchanged. Registry listeners live in a `Set`, with the same behavior as the hint mode store (same function twice is one subscription; a throwing listener stops the rest and the error propagates). In `update`, a new handler alone is swapped without notifying, because no snapshot shows it.
- Stage 4 (review): `DEFAULT_EXCLUSIVE` lives in `constants/entry-defaults.ts` with the entry defaults, and the internal `Warner` has a `warn` method that nothing calls yet (only `warnOnce` is used). Neither is public.
- Stage 5: the listener is split into `listener.ts` (`attachDispatcher`), `listener-hooks.ts` (`createListenerHooks`, the per-registry attach/detach hooks) and `types/{dispatcher,listener-state,listener-holder}.ts`; `RegistryHooks.onFirstRegister` now receives the registry's `dispatch`. The shared state has an extra `target` field (the document the listener is added to) beyond the `{ dispatchers, listener }` shape in 4.7; see stage 5 review 1, finding 1 (stale `target` after a DOM environment is replaced).
- Stage 6: no difference from the plan. Observed at the dist level (review 1): the react bundle inlines the core registry, listener and default-registry modules (tree-shaken to what the default registry needs), but all state sits under `Symbol.for` keys on `globalThis`, so the tsup fallback in section 5 is not needed so far. The react `.d.ts` inlines a structural copy of `ShortcutRegistry` that is mutually assignable with the core one; it does not export that name (spec 3.2 says no core types are re-exported).
- Stage 7: `useShortcut` passes the full options to `register` and reads them from a ref, so the first registration already has the right options (no conflict warning for options applied later). Effect 1 deps are `[registry, keys, scope, matchBy]` (4.11 text says a `matchBy` change re-registers, while its dependency list omitted it). Effect 2 also depends on `registry, keys, scope, matchBy`, so a re-registration is followed by a no-op update. `useShortcutScope` takes `UseShortcutScopeOptions` (exported from `lanzate-shortcuts/react` as a public type, like everything else in 3.4; the public signature is as in 3.2). Helper `getIgnoreSelectorsKey` (`src/react/ignore-selectors-key.ts`) compares `ignoreWhenFocusWithin` by value.
- Stage 8: `useShortcuts` options and `useHintMode` result get exported named types (`UseShortcutsOptions`, `UseHintModeResult`) from `lanzate-shortcuts/react`, in addition to the signatures in 3.2 (additive, like `UseShortcutScopeOptions`). `usePlatform` follows 4.13 exactly: with `hydrateRoot` it uses the server snapshot (`"other"`) for the hydration render and then the real platform; a client-only render (`createRoot`) shows the real platform at once because there is no server markup to match. The spec 4.11 sentence about the hint mode store and a throwing subscriber was verified against the code and made precise (state is committed before notifying; no ghost entry because the store has no handles). `ShortcutProvider`/`useShortcutRegistry` are unchanged.
