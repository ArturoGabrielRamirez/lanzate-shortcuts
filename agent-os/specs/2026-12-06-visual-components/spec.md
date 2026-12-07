# Visual components and theme: technical spec

Requirements: `planning/requirements.md`. Phase 3 of `agent-os/plan.md`. Round 2 (revised after `reviews/plan-review-1.md` and `reviews/plan-review-2.md`).
Everything below is written against the code as it is today (branch `feature/visual-components`, core and state hooks
merged).

## Changes after owner decisions (2026-12-07)

The owner decided Q1 to Q7 (section 11, now all taken). Summary of what moved: Q1 `hideBelow` default is `"touch"` for `WithShortcut`
and the bar, `"never"` for the standalone hint and badge; first-keydown detection is deferred to 0.2. Q2/Q3 only the in-flow `end`
placement, fragment, no wrapper. **Q4 changed**: dark mode is explicit and light by default, with three signals (`.dark` ancestor,
`[data-ls-color-scheme="dark"]`, `[data-ls-color-scheme="auto"]`); no bare `prefers-color-scheme` block (3.3, 4.9, 6, 7, 10). Q5 the badge is
the single-key square and carries the full combination in `aria-label` (4.3, 7). Q6 no built-in text; i18n through props and
`resolveLabel` (README task). Q7 option (a): standalone hint, badge and toggle always render. **The plan as a whole was approved by the owner on 2026-12-07.
(see `tasks.md`).**

Later owner addition (2026-12-07): `WithShortcut` also injects `aria-describedby` (hint id from `useId`, appended to any existing value, only while the hint is rendered), in 4.4 and 7.

## Changes after review 2

Nine minor findings, all resolved (per-finding list at the end, "Changes from review 2"): new tests are told to survive a plain
`bun test` (in-process build, skip pattern for `tests/dist/*`); the bar passes `entry.keys` and `useKeyParts` takes a string only;
Q7 is worded as open and now covers the standalone hint, the badge and the toggle in `disabled`; `buildStyles` takes an explicit
ordered list; the contrast pairs are defined (with alpha compositing for the bar); DTCG `$type` for CSS-string tokens is stated;
the `aria-keyshortcuts` `mod` mapping is fixed (`Control` on non-Mac, `Meta` on Mac); accepting Q2(a) means no position prop in 0.1;
the layout shift of a stored `inline` mode is documented for the README.

## Changes after review 1

Short version (the per-finding list is at the end, section "Changes from review 1"):

- `WithShortcut` is now a fragment: the user's element first, the hint as a conditional following sibling. In `bar` and
  `disabled` mode it leaves nothing in the DOM. Only the in-flow `end` placement exists in 0.1; corner placements are deferred.
- `ignoreMode` is dropped. Standalone `ShortcutHint` and `ShortcutBadge` always render by default, (Q7 option (a), decided 2026-12-07).
- `platform` prop, bar `max` / `filter` / `includeUnlabeled`, `position="top"` and the `placement` prop are cut from 0.1 (listed in 13).
- Contrast test and oklch helper move to stage 2; Style Dictionary 5 and packaging details are added; stage 1 handles eslint and prettier for `design/`.
- `data-*` semantics are fixed per slot, one hook for hide-below, `color-scheme` added, estimate is now 6 to 7 days in seven stages.

## 1. Summary

Built: a style comparison page (outside the package), `tokens/tokens.json` compiled by Style Dictionary into
`theme.css` (`--ls-*` variables), hand-written component rules in `styles.css`, and five React components in
`lanzate-shortcuts/react`: `ShortcutHint`, `ShortcutBadge`, `WithShortcut`, `ShortcutBar` and `ShortcutModeToggle`.

Not built: help dialog, SCSS / Tailwind / TS token outputs, `minimal` and `shadcn` themes, collision-aware
positioning (no JS measuring), corner placements, arrow-key navigation, animations, built-in text or fonts, any runtime dependency.

The components only read the existing hooks (`useShortcuts`, `useHintMode`, `usePlatform`) and the existing formatters
(`getKeyParts`, `getAriaKeyShortcuts`). The core (`src/core`) does not change. The `lanzate-shortcuts` entry does not grow.

## 2. Starting state of the code

| What | Where | Change |
|---|---|---|
| React barrel, hooks only | `src/react/index.ts:1-11` | Add the five components and their prop types |
| `useShortcuts({ activeOnly })`, stable snapshot, empty array on the server | `src/react/use-shortcuts.ts:12-24`, `src/react/constants/empty-shortcuts.ts:4` | Used by the bar as is |
| `useHintMode()` returns `[mode, setMode]`; first render is the default mode (`"bar"`, `src/core/hint-mode/constants/default-hint-mode.ts:4`), stored value applied after mount by `hydrate()` | `src/react/use-hint-mode.ts:10-19` | Used as is |
| `usePlatform()` returns `"other"` on the server and in the hydration render, then the real platform | `src/react/use-platform.ts:20-23`, `src/react/constants/server-platform.ts:4` | Used as is |
| `getKeyParts(keys \| ParsedShortcut, { platform })`, `formatShortcut`, `getAriaKeyShortcuts` | `src/core/keys/format-keys.ts:13,32,38` | Used as is. `getKeyParts` returns modifiers then the key (`["⌘","K"]`, `["Ctrl","K"]`). Mac joins with no separator, others with `+` (`format-keys.ts:34`) |
| `parseKeys` throws a `ShortcutParseError` for invalid strings | `src/core/keys/parse-keys.ts` (exported `src/core/index.ts:3`) | Components let it throw (see 4.1), like `useShortcut` (`src/react/use-shortcut.ts:11`) |
| `ShortcutEntry` has `keys`, `parsed`, `label`, `scope`, `id`; `registry.getLabel(entry)` applies `resolveLabel` | `src/core/registry/types/shortcut-entry.ts:5-21`, `shortcut-registry.ts:40` | The bar renders `getLabel(entry)` through `useShortcutRegistry()` |
| Registry already takes a `platform` option | `src/core/registry/shortcut-registry.ts:51` | Tests use it (or `tests/helpers/stub-platform.ts`); no `platform` prop on components |
| `HINT_MODES = ["bar","inline","disabled"]`, `HintMode` | `src/core/hint-mode/constants/hint-modes.ts:2`, exported `src/core/index.ts:12,16` | Used by the toggle |
| `src/react` is flat with `types/` and `constants/` next to the hooks | `src/react/` | New components go in topic folders `src/react/hint/`, `src/react/bar/`, `src/react/shared/`, each with its own `types/` and `constants/` |
| Build: two tsup entries, `"use client"` banner on the react entry, `dist` cleaned by `clean` | `tsup.config.ts:10-22`, `package.json:69-70` | Add a CSS step after tsup (4.9) |
| `exports` has `.`, `./react`, `./package.json`; `sideEffects: ["**/*.css"]`; `files` whitelist is `dist` + docs | `package.json:22-56` | Add `./theme.css` and `./styles.css` |
| `peerDependencies.react` is `^18.2.0 \|\| ^19.0.0`, optional | `package.json:60-67` | No change. No new runtime dependency |
| Typecheck covers `src`, `tests`, `tsup.config.ts` | `tsconfig.test.json:3-5` | Add `scripts` |
| Lint: functions only, core cannot import React; flat config has no browser globals, `eslint .` lints every `.js` | `eslint.config.js:5-50` | Add `design/**` to `ignores` (stage 1). Scripts are linted too and must be function-only |
| Prettier: only `dist` and `agent-os` are ignored; CI runs `format:check` (`ci.yml:32`) | `.prettierignore`, `.github/workflows/ci.yml:32` | Add `design` to `.prettierignore` (stage 1). `tokens/` and `scripts/` stay formatted |
| DOM tests are opt-in (`setupDom` / `cleanupDom`), helpers exist for SSR and hydration | `tests/dom.ts:6-12`, `tests/helpers/*`, `tests/react/*-ssr.test.tsx` | Reused |
| Nothing visual exists: no CSS, no `design/`, no `scripts/`, no `tokens/` | repo root | New |

## 3. Public API

### 3.1 New exports from `lanzate-shortcuts/react`

```ts
// ---- shared option types (each in its own file under src/react/hint/types/) ----
export type HintContent = "keys" | "label-and-keys"; // default "keys"
export type HintSize = "sm" | "md"; // default "md"
export type HintVariant = "solid" | "outline"; // default "solid"
/**
 * Hide the component on small screens. Pure CSS, so there is no hydration difference.
 * "touch" is not a width: it means a device with a coarse pointer and no hover (phones, tablets).
 * "sm" | "md" | "lg" mean "narrower than 640 | 768 | 1024 px".
 */
export type HintHideBelow = "never" | "touch" | "sm" | "md" | "lg"; // default "touch" for WithShortcut and the bar, "never" for standalone hint and badge (Q1, decided)

// ---- ShortcutHint ----
export interface ShortcutHintProps extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** Key string as in `useShortcut`, for example "mod+k". Invalid strings throw (error boundary). */
  keys: string;
  /** Text shown before the keys when `content` is "label-and-keys". Plain text; no i18n inside the library. */
  label?: string | undefined;
  content?: HintContent | undefined;
  size?: HintSize | undefined;
  variant?: HintVariant | undefined;
  hideBelow?: HintHideBelow | undefined; // default "never" for the standalone hint
}
export const ShortcutHint: ForwardRefExoticComponent<ShortcutHintProps & RefAttributes<HTMLSpanElement>>;

// ---- ShortcutBadge ----
/**
 * Compact square marker with only the main key ("K" for mod+k). Same props as the hint, minus `content` and `label`.
 * The root carries an accessible name with the full combination ("Ctrl + K", Q5). A caller `aria-label` or `title` wins.
 */
export interface ShortcutBadgeProps extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  keys: string;
  size?: HintSize | undefined;
  variant?: HintVariant | undefined;
  hideBelow?: HintHideBelow | undefined; // default "never"
}
export const ShortcutBadge: ForwardRefExoticComponent<ShortcutBadgeProps & RefAttributes<HTMLSpanElement>>;

// ---- WithShortcut ----
/**
 * No wrapper element, so no rest props and no ref of its own. The ref of the child stays on the child.
 * The hint is a following sibling of the child, in flow (the only placement in 0.1).
 */
export interface WithShortcutProps {
  keys: string;
  label?: string | undefined;
  /** The element the hint describes. Rendered first and unchanged apart from `aria-keyshortcuts` and `aria-describedby` (see 4.4). */
  children: ReactNode;
  /** "hint" = key cap(s), "badge" = compact single-key square. Default "hint". */
  appearance?: "hint" | "badge" | undefined;
  content?: HintContent | undefined; // only for appearance "hint"
  size?: HintSize | undefined;
  variant?: HintVariant | undefined;
  /** Default true. `false` removes the hint and the injected attribute. */
  visible?: boolean | undefined;
  /**
   * Default true: when the hint is rendered and the child is a single React element that forwards props, put
   * `aria-keyshortcuts` and `aria-describedby` (appended to any existing value, pointing at the hint's `useId` id) on it.
   * `false` skips both.
   */
  ariaKeyShortcuts?: boolean | undefined;
  hideBelow?: HintHideBelow | undefined; // default "touch" (Q1, decided)
}
export function WithShortcut(props: WithShortcutProps): ReactElement;

// ---- ShortcutBar ----
export type ShortcutBarPosition = "bottom" | "static"; // default "bottom" (fixed, centered); "static" = in flow

export interface ShortcutBarProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Muted heading on the left (plain text from the app, no default). Omitted: no heading and no divider. */
  label?: ReactNode;
  /** Only entries whose scope is in this list. Default: every active shortcut. */
  scopes?: readonly string[] | undefined;
  position?: ShortcutBarPosition | undefined;
  size?: HintSize | undefined;
  hideBelow?: HintHideBelow | undefined; // default "touch" (Q1, decided)
}
export const ShortcutBar: ForwardRefExoticComponent<ShortcutBarProps & RefAttributes<HTMLDivElement>>;

// ---- ShortcutModeToggle ----
export interface ShortcutModeToggleProps extends Omit<ComponentPropsWithoutRef<"div">, "children" | "onChange"> {
  /** Controlled mode. Default: the registry's hint mode (`useHintMode`). */
  value?: HintMode | undefined;
  onChange?: ((mode: HintMode) => void) | undefined;
  /** Which modes to offer, in order. Default: `HINT_MODES`. */
  modes?: readonly HintMode[] | undefined;
  /** Text per mode; the library has no built-in prose (Q6). Missing entries fall back to the mode id ("bar", "inline", "disabled"). */
  labels?: Partial<Record<HintMode, ReactNode>> | undefined;
  size?: HintSize | undefined;
}
export const ShortcutModeToggle: ForwardRefExoticComponent<ShortcutModeToggleProps & RefAttributes<HTMLDivElement>>;
```

The `...Props` types and the four option types (`HintContent`, `HintSize`, `HintVariant`, `HintHideBelow`) plus
`ShortcutBarPosition` are exported as types. Everything else is private (not in the barrel).

Deferred (not in 0.1, listed in 13 so they are not forgotten): `platform` prop, bar `max` / `filter` / `includeUnlabeled`,
`position="top"`, the `placement` prop and the corner placements.

### 3.2 New package files

```jsonc
// package.json exports. Plain string values, no `types` condition: CSS is a side-effect import, there is nothing to type.
"./theme.css": "./dist/theme.css",   // generated --ls-* variables (industrial)
"./styles.css": "./dist/styles.css"  // component rules, read the variables, all selectors :where()-wrapped
```

Use: `import "lanzate-shortcuts/theme.css"; import "lanzate-shortcuts/styles.css";` (two imports on purpose: the theme
can be swapped or replaced by the user's own variables without touching the component rules).

### 3.3 CSS variables (`--ls-*`, minimal set, all in `tokens.json`)

Names are final-candidate; values come from the style the owner picks in stage 1.

| Group | Variables |
|---|---|
| Base | `--ls-font-mono`, `--ls-font-size-sm`, `--ls-font-size-md`, `--ls-radius`, `--ls-radius-sm` |
| Color (light and dark) | `--ls-color-surface`, `--ls-color-text`, `--ls-color-muted`, `--ls-color-border`, `--ls-color-accent`, `--ls-color-focus` |
| Key cap | `--ls-key-bg`, `--ls-key-fg`, `--ls-key-border`, `--ls-key-height-sm`, `--ls-key-height-md`, `--ls-key-padding-x`, `--ls-key-gap`, `--ls-key-sep-color`, `--ls-key-outline-bg` |
| Inline hint and badge | `--ls-hint-offset`, `--ls-badge-size` |
| Bar | `--ls-bar-bg`, `--ls-bar-fg`, `--ls-bar-border`, `--ls-bar-blur`, `--ls-bar-shadow`, `--ls-bar-offset`, `--ls-bar-z`, `--ls-bar-separator` (a CSS string, value includes the quotes: `"\"·\""` in JSON) |
| Toggle | `--ls-toggle-bg`, `--ls-toggle-active-bg`, `--ls-toggle-active-fg` |

(`--ls-hint-z` is gone: the hint is in flow, it needs no z-index.)

Color scheme (Q4, decided): **dark is explicit, light is the default.** With no signal the page is light, whatever the OS prefers.
The generator writes these selectors, all with `color-scheme` declared in each block:

| Selector | Effect |
|---|---|
| `:root` | Light values and `color-scheme: light` (the default) |
| `.dark` | Dark values for any element with the class; custom properties inherit, so everything below it follows (Tailwind and shadcn convention; a nested `.dark` section inside a light page works) |
| `[data-ls-color-scheme="dark"]` | Same dark values, explicit, on any element (also nestable) |
| `[data-ls-color-scheme="light"]` | Light values again, so a light section can sit inside a dark one |
| `@media (prefers-color-scheme: dark) { [data-ls-color-scheme="auto"] { dark values } }` | Follows the OS **only when the app asks** by putting `data-ls-color-scheme="auto"` on an element (usually `<html>`) |

There is **no bare `prefers-color-scheme` block**: nothing outside the `[data-ls-color-scheme="auto"]` selector reacts to the OS.
Precedence (documented in the README): an explicit attribute value (`light` or `dark`) beats `.dark`, which beats `auto`. Because the
variables are inherited and the nearest declaring ancestor wins, the generator orders the blocks `:root`, `auto` (inside the media
query), `.dark`, `[data-ls-color-scheme="dark"]`, `[data-ls-color-scheme="light"]` and gives all of them the same specificity
(one class or one attribute), so on the same element the later block wins, which yields the stated order. On different
elements the closest one wins (normal inheritance). The dark declarations come from one source in the generator (one function builds the dark declaration list; it is
printed three times: under `.dark`, under the attribute selector and inside the `auto` media query), so the blocks cannot drift.

### 3.4 `data-*` attributes and `ls-*` classes

One meaning per attribute name. `data-*` is public API from 0.1.0.

| Component | Root `data-slot` | Other `data-*` on root | Classes |
|---|---|---|---|
| ShortcutHint | `hint` | `data-size`, `data-variant`, `data-hide-below` | `ls-hint`, `ls-hint--sm`, `ls-hint--outline`; children `ls-hint__label` (`hint-label`), `ls-keys` (`keys`), `ls-key` (`key`), `ls-keys__sep` (`separator`) |
| ShortcutBadge | `badge` | `data-size`, `data-variant`, `data-hide-below` (plus `aria-label` / `title`, 4.3) | `ls-badge`, `ls-badge--sm`, `ls-badge--outline` |
| WithShortcut | none (no wrapper); the hint it adds is a normal `ShortcutHint` or `ShortcutBadge` (root `data-slot` `hint` or `badge`) with the extra class `ls-with-shortcut__hint` | the added hint carries `data-hide-below` like any hint | `ls-with-shortcut__hint` only |
| ShortcutBar | `bar` | `data-position`, `data-size`, `data-hide-below` | `ls-bar`, `ls-bar--<position>`, `ls-bar--sm`; children `ls-bar__label` (`bar-label`), `ls-bar__list` (`bar-list`), `ls-bar__item` (`bar-item`), `ls-bar__entry-label` (`bar-entry-label`) |
| ShortcutModeToggle | `mode-toggle` | `data-active-mode` (the current mode of the group), `data-size` | `ls-toggle`, `ls-toggle--sm`; options `ls-toggle__option` (`mode-toggle-option`) with `data-option` (the mode this button selects) and `data-active` |

Small screens use **only** `data-hide-below` (no `ls-*--hide-below-*` class variants): CSS selects
`:where([data-hide-below="md"])`. `data-mode` is not used anywhere (the bar renders only in `bar` mode, so the attribute carried no information).

User `className` is appended after the library classes. `data-slot` values are stable public API.

### 3.5 Defaults and semver

All additive. The library is `0.0.0` and `private`; the first publish is `0.1.0` (phase 5). Every item above is public
from `0.1.0`, so a later rename is a breaking change (allowed in `0.x` with a changelog line). No existing export,
hook signature, `data-*` attribute or class changes. Cutting props now (13) is the cheap option: adding a prop later is
not breaking, removing it is.

## 4. Behavior rules

### 4.1 Key display (shared by hint, badge, bar): `useKeyParts(keys)`

Private hook in `src/react/hint/use-key-parts.ts`; modeled on `usePlatform` (`src/react/use-platform.ts`).

- Input: a key string only (the public contract is `keys: string`). The bar passes `entry.keys`, not `entry.parsed`; the
  memoized parse makes this cheap. No platform argument (the `platform` prop is cut).
- `const platform = usePlatform();` is called unconditionally on every render. Parts come from
  `getKeyParts(keys, { platform })`. The parse is memoized on `keys` (`useMemo`) so `parseKeys` runs once per distinct string.
- Output: `{ parts: readonly string[], separator: string | null, ariaShortcuts: string, combinationLabel: string }`. `combinationLabel` is `parts.join(" + ")` ("Ctrl + K", "⌘ + K"), used by the badge name (4.3). `separator` is `null` on
  `mac` (no separator, `⌘K`) and `"+"` elsewhere, matching `formatShortcut` (`format-keys.ts:34`).
  `ariaShortcuts = getAriaKeyShortcuts(keys, { platform })`.
- The visual gap between keys comes from CSS (`gap: var(--ls-key-gap)` on `.ls-keys`), never from whitespace text nodes, so
  server and client text are identical. With no separator on Mac the caps sit adjacent only through that gap; a screen reader
  reads "command K" in either case.
- Invalid `keys` string: `parseKeys` throws a `ShortcutParseError` during render; the nearest error boundary sees it.
  Same contract as `useShortcut`. No try/catch, no silent fallback.
- Hydration: server and hydration render use `"other"` (`SERVER_PLATFORM`), so `Ctrl+K` is server HTML, then `⌘K`
  after hydration on Mac (same behavior and cost as `usePlatform`, documented there).
- IME, layouts, `Mod`: not relevant to display; `mod` resolves through `getKeyParts`.

### 4.2 `ShortcutHint`

- Renders `<span data-slot="hint" class="ls-hint ...">`. Inside: optional label `<span data-slot="hint-label">` (only
  when `content === "label-and-keys"` and `label` is non-empty), then one `<kbd data-slot="keys" class="ls-keys">` whose
  children are one `<kbd data-slot="key" class="ls-key">` per part, with `<span data-slot="separator"
  aria-hidden="true">+</span>` between them when `separator` is not null. Nested `<kbd>` is the HTML way to write a
  key combination.
- `content="label-and-keys"` with no `label`: renders keys only (no empty label node). No warning.
- Rest props go on the root span; `className` is appended; `ref` is the root span (`forwardRef`, works on React 18 and 19).
- `hideBelow` defaults to `"never"` on the standalone hint: someone who places a hint by hand wants to see it (Q1, decided).
- Never reads the registry, the mode or storage. **Always renders, in every mode, including `disabled` (Q7 option (a), decided).** Only what the library places by itself (`WithShortcut`, the bar) obeys the mode.
- The hint never sets `aria-hidden` on itself (its text is real content when used alone).
- Closest analog for structure: the `PlatformProbe` shape in `tests/helpers/platform-probe.tsx` (hook + render), and the
  component guidance in `agent-os/standards/frontend/components.md`.

### 4.3 `ShortcutBadge`

- Same as the hint but renders `<span data-slot="badge" class="ls-badge"><kbd data-slot="key" class="ls-key">K</kbd></span>`:
  only the last part (the main key) in a bordered square (`--ls-badge-size`). Modifiers are left out on purpose; the full
  combination is in `aria-keyshortcuts` (when used through `WithShortcut`) and in the bar.
- **Accessible name (Q5, decided):** the root span has `aria-label={combinationLabel}` ("Ctrl + K") and `role="img"`, so a screen
  reader announces the full combination and not only "K". `role="img"` is needed because `aria-label` on a plain `span` is not
  reliably announced; the inner `kbd` text is then replaced by the label for assistive tech. A caller-supplied `aria-label`
  or `aria-labelledby` wins; the same text is also set as `title` (sighted hover) unless the caller passes `title`. The label
  follows the platform exactly like the visible key (`Ctrl + K` on the server, `⌘ + K` after mount on Mac). The label is made of key names
  only, so it needs no translation.
- A shortcut whose main key is a long name (`Esc`, `Enter`) still renders its display text; the square grows in
  inline size (`min-inline-size`, not `inline-size`).
- Always renders in every mode, like the hint (Q7 option (a), decided). `hideBelow` default `"never"` (Q1).

### 4.4 `WithShortcut`

Input: `keys`, `children`, options above.

- Calls `useHintMode()` for `mode` and `useKeyParts(keys)` (so `usePlatform` runs unconditionally, hooks order is fixed).
- Returns a fragment: `<>{child}{showHint && <Hint/>}</>`, where `showHint = visible !== false && mode === "inline"`. The
  child is always the first fragment child, at a fixed position, so React keeps its identity: it does not remount when
  the hint appears or goes away, and focus and state survive a mode change.
- In `bar` and `disabled` mode (and with `visible={false}`) the output is exactly the child: no wrapper, no hint, no added
  attribute, no listener. This is the literal "disabled leaves no trace" of the requirements.
- The hint is a `ShortcutHint` (appearance `hint`) or `ShortcutBadge` (appearance `badge`) placed directly after the child
  in flow, with the extra class `ls-with-shortcut__hint` (`margin-inline-start: var(--ls-hint-offset); vertical-align: middle`).
  It is not absolutely positioned and has no `pointer-events` trick. `end` is the only placement. A block-level child
  (full-width button) pushes the hint to the next line; the app wraps in its own flex row if it wants them side by side
  (documented, with a one-line example).
- `aria-keyshortcuts`: when `ariaKeyShortcuts !== false`, the hint is shown, and `children` is a single valid React
  element (`isValidElement`, not a Fragment), the element is cloned with `aria-keyshortcuts={ariaShortcuts}` unless it
  already has that prop. The clone keeps `key` and `ref`. If `children` is anything else (text, several nodes, Fragment),
  no attribute is added.
- `aria-describedby` (owner-approved addition): under the same condition as `aria-keyshortcuts` (hint actually rendered:
  `mode === "inline"` and `visible !== false`; `ariaKeyShortcuts !== false`; `children` a single valid React element, not a
  Fragment), the clone also gets `aria-describedby` pointing at the hint's id. The id comes from `useId()`, called
  unconditionally at the top of the component (fixed hook order, stable between server render and hydration), and is passed as
  `id` to the `ShortcutHint` or `ShortcutBadge` through its rest props. Merge rule: if the child already has
  `aria-describedby`, the hint id is appended after a space (`"existing-id hint-id"`), never overwritten; the hint id is not
  added twice if it is already present. Both attributes are written in the same `cloneElement` call. When the hint is not rendered (`bar`,
  `disabled`, `visible={false}`, hidden mode), nothing is added and no id exists in the DOM: the child is untouched, so no
  dangling reference. The shortcut is **not** put in the child's accessible name (no `aria-label` change, no text content):
  it stays a description. The badge already has `role="img"` and an `aria-label` with the full combination, so describing by
  it reads "Ctrl + K". Non-forwarding custom child: the attribute is dropped like `aria-keyshortcuts`, and the hint (which keeps
  its `id`, harmless) stays readable in flow. Documented with the same "forward props to your root" note. `hideBelow` only hides with
  CSS (`display: none`), which also removes it from the accessibility tree, so a description pointing to a hidden hint resolves to
  nothing in assistive tech; accepted (the hint is hidden because there is no keyboard).
- The hint is **never** `aria-hidden`. Injection can fail silently when the child is a custom component that does not
  forward unknown props, and a hidden hint would then leave assistive tech with nothing. The visible kbd text next to the
  element is, at worst, a mild duplicate of `aria-keyshortcuts`. Documented: custom components must forward props to their root
  to get the attribute. Tested with a non-forwarding child (hint still readable).
- No `aria-keyshortcuts` or `aria-describedby` is injected in `disabled` or `bar` mode or with `visible={false}` ("disabled means absent",
  `agent-os/standards/frontend/accessibility.md`).
- Does not register a shortcut. It only describes one; the app registers it with `useShortcut`. A mismatch between the hint
  and the real key is the app's responsibility (docs say so).
- Hydration: server render is the default mode (`bar`), so only the child is in server HTML. After mount, a stored `inline` mode
  adds the hint in a normal re-render (same path as `useHintMode`, `use-hint-mode.ts:10-19`).
- Corner placements (overlay on a corner, half outside) are deferred: they need a positioned wrapper or CSS anchor
  positioning, and the wrapper would break the "no trace" rule. See 13.

### 4.5 `ShortcutBar`

Two components (private split, modeled on how `useHintMode` hydrates in an effect):

- `ShortcutBar` (public): `const [mode] = useHintMode(); if (mode !== "bar") return null; return <ShortcutBarContent .../>`.
  So in `inline` and `disabled` mode it renders nothing and holds no registry subscription (only the hint-mode one).
- `ShortcutBarContent` (private): `useShortcuts()` (active only), `useShortcutRegistry().getLabel`. Selection is the pure
  function `selectBarEntries(entries, { scopes, getLabel })` in `src/react/bar/select-bar-entries.ts`: keep registry order
  (top scope first, then newest first, as `getActiveShortcuts` documents, `shortcut-registry.ts:22-27`), then `scopes`,
  then drop entries without a label (the bar has nothing to say about them).
- Empty state: if the selection is empty, return `null` (no empty pill). Same on the server and in the hydration render,
  because the server snapshot is empty (`empty-shortcuts.ts:4`).
- Markup: `<div data-slot="bar" role="group" data-position data-size data-hide-below class="ls-bar ...">`, optional
  `<span data-slot="bar-label">` (the `label` prop, no built-in default, Q6), then `<ul data-slot="bar-list">` with one `<li data-slot="bar-item">`
  per entry: `<span data-slot="bar-entry-label">{label}</span>` (text from `registry.getLabel(entry)`: the entry `label` or `resolveLabel`, so i18n works through props, Q6) and a `ShortcutHint` (`content="keys"`) built from
  `entry.keys` (a string, like the public prop; `useKeyParts` memoizes the parse). The separator between entries is CSS (`li + li::before { content: var(--ls-bar-separator) }`), so it is not
  in the DOM or the accessibility tree. The token value includes the CSS string quotes (3.3).
- Accessible name: the bar is `role="group"`; if the caller passes `aria-label` or `aria-labelledby` it is applied. If
  the caller passes `label` (text) and no `aria-labelledby`, the label span gets an id (`useId`) and the group
  `aria-labelledby`. No `aria-live` (it changes on every scope change and would be noisy).
- Keys: `entry.id` is the list key.
- `position="bottom"`: `position: fixed`, centered with logical insets, offset `--ls-bar-offset`.
  `position="static"`: normal flow, for embedding and for the comparison and demo pages. A fixed bar is not portaled: an
  ancestor with `transform` or `filter` changes where it anchors (documented limitation).
- Several providers: each bar reads its own registry through `useShortcutRegistry()`.

### 4.6 `ShortcutModeToggle`

- Closest analog: `useHintMode` result shape (`use-hint-mode-result.ts:4`).
- Renders `<div data-slot="mode-toggle" role="group" data-active-mode={current} class="ls-toggle">` with one
  `<button type="button" data-slot="mode-toggle-option" data-option={m} data-active aria-pressed={active}>` per offered
  mode. Group accessible name comes from the caller's `aria-label` / `aria-labelledby` (no default text).
- Uncontrolled (no `value`): `[mode, setMode] = useHintMode()`; clicking calls `setMode(m)`. Controlled: `value` wins and
  `onChange(m)` is called; the store is not touched. In both cases `onChange` is also called when provided.
- `modes` filters and orders the options; an empty array renders nothing. Unknown ids are dropped (`isHintMode`).
- Keyboard: every button is a tab stop (native buttons, no roving tabindex in 0.1); Enter and Space work natively. Visible
  focus ring from `--ls-color-focus`.
- The toggle is **not** hidden in `disabled` mode: it is the control that gets the hints back. It is placed by the app, like
  the standalone hint and badge, so it renders in all three modes (Q7 option (a), decided). It
  is not hidden below any breakpoint.
- Labels are the caller's `ReactNode`s through the `labels` prop (Q6: no built-in text). Fallback is the mode id string, which is an identifier, not prose.
- Hydration: `aria-pressed` starts from the default mode, then follows the stored mode after mount.

### 4.7 Shared helper

`src/react/shared/join-class-names.ts`: `joinClassNames(...parts: (string | false | null | undefined)[]): string`.
Pure, no dependency (no `clsx`). Only used for the `ls-*` plus user `className` join.

### 4.8 Styling rules (`src/styles/*.css`)

- Hand-written, one file per component (`hint.css`, `badge.css`, `with-shortcut.css`, `bar.css`, `toggle.css`) plus
  `base.css` (nothing but `:where(.ls-*) { box-sizing: border-box }`). `buildStyles()` takes an explicit ordered list
  (`STYLE_FILES` in `scripts/constants/style-files.ts`: `base`, `hint`, `badge`, `with-shortcut`, `bar`, `toggle`) and
  concatenates exactly those into `dist/styles.css`. It never reads the directory (alphabetical order would put `badge`
  before `hint`) and it does not skip missing files: each stage appends its file to the list in the same commit that adds the
  file (stage 3: `base`, `hint`; stage 4: `badge`, `with-shortcut`; stage 5: `bar`; stage 6: `toggle`). A listed file that does
  not exist throws, so a typo fails the build.
- Every selector is wrapped in `:where(...)` so specificity is 0 and any user rule, Tailwind utility or later
  stylesheet wins without `!important`. No `@layer` (an unlayered user rule already wins, and layers add browser-support
  questions without a gain here).
- Only `--ls-*` variables for visuals; no hard-coded color, size or font. Logical properties (`inline`, `block`, `margin-inline-start`)
  everywhere.
- Small screens (CSS only, so SSR and hydration are unaffected), selected by `[data-hide-below]` only:
  `touch` uses `@media (hover: none) and (pointer: coarse)` (Q1; limitation: a tablet with a Bluetooth keyboard and no mouse may still report a coarse pointer and stay hidden; `hideBelow="never"` fixes it; detecting the first physical keydown to reveal hints is deferred to 0.2), `sm` / `md` / `lg` use `@media (max-width: 639.98px | 767.98px | 1023.98px)`.
  Hidden means `display: none` (removed from layout and the accessibility tree). Breakpoints are fixed in `styles.css` and
  documented; a user who needs other widths sets `hideBelow="never"` and writes a media query on `.ls-hint`.
- `@media (forced-colors: active)`: use system colors (`CanvasText`, `Canvas`, `ButtonBorder`) and keep borders.
  `@media (prefers-contrast: more)`: raise border and text to full strength through the variables.
  `@media (prefers-reduced-motion: no-preference)` is the only place a transition may be defined (0.1 defines none).
- Focus ring for the toggle options: `:focus-visible { outline: 2px solid var(--ls-color-focus); outline-offset: 2px }`.

### 4.9 Tokens and build

- Source: `tokens/tokens.json`, DTCG (`$type`, `$value`). Dark values use the standard `$extensions` hook:
  `"$extensions": { "lanzate-shortcuts": { "dark": "<value>" } }` on the color tokens that change.
  **Token references (`{color.accent}`) are not used anywhere**: with no transforms they would not resolve, and dark values in
  `$extensions` are never resolved either. Every value is a literal.
- `scripts/build-tokens.ts` exports `buildTheme(): Promise<string>` and, when run directly (`import.meta.main`, Bun-only, fine
  for scripts; `tsconfig.test.json` has `types: ["bun"]`), writes `dist/theme.css`. It uses Style Dictionary 5
  (`style-dictionary`, devDependency, ESM, DTCG-native) with:
  - one custom format `ls/css-variables` (registered with `registerFormat`) that writes, in this order, `:root` (light), the
    `@media (prefers-color-scheme: dark) { [data-ls-color-scheme="auto"] { ... } }` block, `.dark`, `[data-ls-color-scheme="dark"]` and
    `[data-ls-color-scheme="light"]`, each with `color-scheme` (Q4). It never writes a bare `@media (prefers-color-scheme)` block or a
    `:root:not(...)` rule: dark needs an explicit signal. The dark list is built once and printed three times;
  - names written **explicitly** in the format as `` `--ls-${token.path.join("-")}` `` (kebab-cased path: `key.bg` gives `--ls-key-bg`).
    Do not rely on `name/kebab` plus `prefix: "ls"`: that yields `ls-key-bg` without the leading `--`;
  - **no value transforms**: colors (`oklch(...)`) and sizes are written exactly as in the JSON. This avoids the color
    transform rewriting `oklch` (a known risk, see 9) and keeps the output readable. String tokens that are CSS strings
    carry their quotes in the value (`--ls-bar-separator`), because with no transforms a bare `·` is invalid inside `content: var(...)`;
  - **`$type` per token**: colors use `color`, sizes and radii `dimension`, `--ls-font-mono` `fontFamily`, `--ls-bar-z` `number`.
    Pure CSS-string tokens (`--ls-bar-shadow`, `--ls-bar-blur`, `--ls-bar-separator`) have **no `$type`**, because the DTCG
    `shadow` type is an object, not a CSS string, and a mismatched type can make Style Dictionary 5 warn or throw. `oklch(...)`
    values are carried as `color`-typed strings; since no transform runs, the type is not interpreted. The stage 2 check
    confirms the SD5 build prints no warning (a build that logs a warning fails the stage);
  - a header comment: `Generated from tokens/tokens.json. Do not edit.`
- Stage 2 first confirms that Style Dictionary 5 runs under Bun (`bun scripts/build-tokens.ts`, ESM, node APIs). If it does
  not, the fallback is to run that one script with `node` (the CI Node job already exists) and keep everything else on Bun; the
  decision is recorded in the stage report before anything is built on it.
- `scripts/build-styles.ts` exports `buildStyles(): string` (concatenation of the ordered `STYLE_FILES` list, 4.8; reads the
  files, so not pure I/O-wise, deterministic) and writes `dist/styles.css` when run directly.
- `package.json` scripts: `build:css` = `bun scripts/build-tokens.ts && bun scripts/build-styles.ts`;
  `build` = `bun run clean && tsup && bun run build:css`. `test:dist` keeps working because it runs `build`.
- Scripts are functions only (lint rule), typed (added to `tsconfig.test.json`), English comments.
- Style Dictionary is a build-time devDependency; nothing from it ships. `dist/theme.css` and `dist/styles.css` are
  generated and git-ignored with the rest of `dist`.

## 5. Changes to existing code

| File | Change | Why / paths checked |
|---|---|---|
| `src/react/index.ts` | Add 5 component exports and 6 type exports | Only barrel touched. `tests/dist/shared-core.test.ts` and CI import `dist/react/index.*`; the new exports are additive |
| `package.json` | `exports` (+2 CSS, plain strings), `scripts` (`build:css`, `build`, and `check:package` with the CSS exclusion if needed, see below), `devDependencies` (+`style-dictionary`) | `files` already ships all of `dist`. `sideEffects: ["**/*.css"]` is correct as is, bundlers keep the CSS imports |
| `check:package` (in `package.json`) | Starts as is. If `attw --pack . --profile node16` flags the two `.css` subpaths (it expects JS or types), the fallback is decided in stage 2: add `--exclude-entrypoints ./theme.css ./styles.css`. publint is expected to pass | Packaging proof, spec 12 |
| `tsconfig.test.json` | `include` + `scripts` | Typecheck the scripts |
| `eslint.config.js` | Add `design/**` to `ignores` (the comparison page is a hand-made `.js`, and the flat config has no browser globals, so `document` and `window` would raise `no-undef`) | Stage 1. `scripts/` stays linted |
| `.prettierignore` | Add `design` (static page, hand formatted, never shipped). `tokens/` and `scripts/` are NOT ignored: they pass `format:check` (CI `ci.yml:32`) | Stage 1 |
| `.github/workflows/ci.yml` | No change expected: it already runs `bun run build` and imports `dist` | Verify in stage 2 that the Node 22/24 job (which runs the built package without bun) is unaffected: `build:css` runs only at build time, with bun |
| `tests/dist/` | Add `theme-css.test.ts` (reads `dist/*.css`) and a pack check (`bun pm pack --dry-run`, or `npm pack --dry-run --json`: both CSS files are in the tarball and `exports` resolves them) | `bun run test:dist` builds first. CI runs a plain `bun test` before `bun run build` (`ci.yml:30-32`), so every new `tests/dist/*` file starts with the same `existsSync(dist/...)` skip-with-message as `tests/dist/shared-core.test.ts`, and the pack check also skips with a message when the packer binary is missing |
| `scripts/constants/style-files.ts` | New: the ordered `STYLE_FILES` list (4.8) | Keeps the constant out of the logic file |

Nothing in `src/core` changes. `src/react/use-*.ts`, `registry-context.tsx` and all existing tests stay as they are.
Paths touching the same state (hint mode store, platform, registry listing) are read-only for the new components: they
call `useHintMode`, `usePlatform` and `useShortcuts`, plus `setMode` from the toggle (the existing setter, already
validated and persisted by the store).

New folders and files (each type or constant in its own file, kebab-case, logic files only contain functions):

```
design/style-comparison/            (stage 1; NOT shipped: not in package.json "files")
  index.html, compare.css, variants/*.css, compare.js (tiny, theme and width switches), README.md
tokens/tokens.json                  (stage 2)
scripts/build-tokens.ts, build-styles.ts
src/styles/base.css, hint.css, badge.css, with-shortcut.css, bar.css, toggle.css
src/react/shared/join-class-names.ts
src/react/hint/
  shortcut-hint.tsx, shortcut-badge.tsx, with-shortcut.tsx, use-key-parts.ts
  types/ hint-content.ts hint-size.ts hint-variant.ts hint-hide-below.ts
         shortcut-hint-props.ts shortcut-badge-props.ts with-shortcut-props.ts key-parts.ts
  constants/ hint-defaults.ts
src/react/bar/
  shortcut-bar.tsx, shortcut-bar-content.tsx, shortcut-mode-toggle.tsx, select-bar-entries.ts
  types/ shortcut-bar-props.ts shortcut-bar-position.ts shortcut-mode-toggle-props.ts select-bar-options.ts
  constants/ bar-defaults.ts
tests/helpers/oklch.ts              (stage 2, oklch to sRGB and contrast ratio)
```

## 6. UI and styling

- Three hint modes: `bar` (the bar shows, `WithShortcut` is just the child), `inline` (`WithShortcut` adds a hint after the
  child, the bar renders `null`), `disabled` (neither renders anything; the toggle still shows; standalone hints and badges still
  render because the app placed them: Q7 option (a), decided).
- Empty states: bar with no matching entries renders `null`; hint with `content="label-and-keys"` and no label renders keys only;
  toggle with no `modes` renders nothing.
- `disabled` mode leaves in the DOM: from `WithShortcut`, nothing but the user's own element, untouched (no wrapper, no
  attribute); from the bar, nothing. The toggle, and standalone hints and badges, remain (Q7 option (a), decided).
- Look: values from the style picked in stage 1. Reference for the default (from requirements): warm cream light surface
  (about `oklch(95% 0.024 83)`), near-black text, coral accent (about `oklch(0.68 0.18 35)`), radius 0.625rem, key cap 11px
  mono semibold 20px high (12px and 24px for `md`), 6px padding, bordered, muted background; bar = bottom-center pill with
  blur, 1px border, soft shadow, muted uppercase label with a divider, entries separated by a middle dot; badge 16px square.
  The stage-1 page decides whether `md`/`sm` map to these sizes and shows the contrast ratios of each variant (see 7).
- Fonts: system monospace stack in `--ls-font-mono`; no font files, no `@font-face`.
- Dark scheme (Q4): light by default; dark only through `.dark` on an ancestor, `[data-ls-color-scheme="dark"]`, or `[data-ls-color-scheme="auto"]` (follows the OS only when the app asks). `color-scheme` is set so native UI matches.

## 7. Accessibility

- Semantic `<kbd>` for every key; nested `kbd` for a combination; the `+` separators are `aria-hidden` and carry no meaning.
- `aria-keyshortcuts` on the wrapped element only (4.4), using `getAriaKeyShortcuts` (`Control`, `Meta`, `Alt`, `Shift`
  names; `mod` resolves per platform: `Control+K` on non-Mac, `Meta+K` on Mac, as `getAriaKeyShortcuts` does). The inline hint is not `aria-hidden` (4.4 explains why).
- `aria-describedby` on the wrapped element, only while the hint is rendered, pointing at the hint's `useId` id and appended to
  any existing value (4.4). The shortcut is a description, never part of the accessible name. The badge's `role="img"` plus
  `aria-label` makes the description read as the full combination. Risk: a screen reader may announce the shortcut twice
  (`aria-keyshortcuts` and the description). Not decided in the code: the NVDA and VoiceOver manual check in stage 4 settles
  whether to keep both or only one (see tasks, stage 4).
- Badge (Q5): `role="img"` with `aria-label` holding the full combination ("Ctrl + K") and the same `title`; the visible square shows only the main key. A caller `aria-label` wins.
- Bar: `role="group"` with a name when the app provides one; list semantics inside; not focusable, not live.
- Toggle: native buttons with `aria-pressed`, visible `:focus-visible` ring, keyboard-only use through Tab, Enter, Space.
- Contrast pairs (the list the test in stage 2 covers, each in **both schemes** (light values and the dark values from `$extensions`, which the three dark selectors print), read from `tokens.json`):

  | Pair | Kind | Min |
  |---|---|---|
  | `--ls-key-fg` on `--ls-key-bg` | text | 4.5:1 |
  | `--ls-key-fg` on `--ls-color-surface` (outline variant: transparent background, so it sits on the surface) | text | 4.5:1 |
  | `--ls-bar-fg` on `--ls-bar-bg` | text | 4.5:1 |
  | `--ls-color-muted` on `--ls-bar-bg` (bar label and entry labels) | text | 4.5:1 |
  | `--ls-toggle-active-fg` on `--ls-toggle-active-bg` | text | 4.5:1 |
  | `--ls-color-focus` on `--ls-color-surface` | non-text | 3:1 |
  | `--ls-key-border` on `--ls-color-surface` and `--ls-bar-border` on `--ls-color-surface` | non-text | 3:1 (or documented as decorative if the owner's pick has a border below it, since the key text carries the meaning) |

  The risky pair is `--ls-toggle-active-fg` on the coral accent (about `oklch(0.68 0.18 35)`): white on it is near 3:1, so
  the active foreground must be dark or the accent darker; stage 2 fixes the value, not stage 7. The bar background is
  translucent (blur): `tests/helpers/oklch.ts` provides `compositeOver(fg, alpha, bg)` and the test composites `--ls-bar-bg`
  over `--ls-color-surface` (the worst case is the page surface; a busy backdrop under the blur is not testable and is
  documented as a limit). The coral accent is used for borders, the focus ring and the active toggle background (non-text, 3:1), not for small
  text on cream (about 2.9:1, it fails). The ratios are shown on the stage 1 page (or its README) so the owner picks knowing
  them, and the **contrast test runs in stage 2** with the tokens (not in stage 7), so a failure changes the palette before any
  component is built on it.
- `forced-colors` and `prefers-contrast` handled in CSS (4.8). Reduced motion: no motion in 0.1.
- Hidden-on-small-screens uses `display: none`, so a hidden hint is not announced either.
- Screen reader pass before 0.1.0 is a manual item (stage 7 manual check), per the accessibility standard.

## 8. SSR, hydration and persistence

| Piece | Server and hydration render | After mount |
|---|---|---|
| `ShortcutHint`, `ShortcutBadge` | Keys formatted for `"other"` (`Ctrl+K`); `aria-keyshortcuts` (when injected) is `Control+K` | `⌘K` on Mac through `usePlatform`'s external-store update; `aria-keyshortcuts` becomes `Meta+K` at the same time as the visible hint |
| `WithShortcut` | Only the child (default mode `bar`) | Hint appears after the child if the stored mode is `inline`. This shifts the neighbours of the child (layout shift), inherent to the hydration-safe design: the README (stage 7) documents it and the option of an app-level default mode so the first render already matches the user's usual mode |
| `ShortcutBar` | `null` (default mode `bar`, but `useShortcuts` is empty on the server, so also empty selection: `null`) | Appears after effects register shortcuts; stored mode applied by `hydrate()` |
| `ShortcutModeToggle` | Options with the default mode active | Follows stored mode |
| `theme.css` / `styles.css` | Static files, no JS | Light by default; dark through `.dark`, `data-ls-color-scheme="dark"`, or `="auto"` plus the OS preference |

Nothing reads `window`, `document`, `navigator`, `matchMedia` or storage during render: small-screen behavior and dark mode are CSS
only (dark needs an explicit signal in the markup, so server and client agree with no flash). Persistence is the existing hint mode store (`localStorage` adapter, swappable through `ShortcutRegistryOptions.hintMode`);
the components add no storage. A server render of `renderToString` must be byte-equal to the first client render (tested
with the same helpers as `state-hooks-hydration.test.tsx`).

## 9. Edge cases

| Case | What happens | Where |
|---|---|---|
| Invalid `keys` string | `ShortcutParseError` thrown in render, caught by an error boundary | 4.1 (`parseKeys`) |
| Same key twice in the bar (two scopes) | `getActiveShortcuts` already removes the shadowed one; the bar shows what can fire | `shortcut-registry.ts:22-27` |
| Entry without label | Skipped by the bar (deferred option to show them) | 4.5 `selectBarEntries` |
| `resolveLabel` returns text | Bar uses `registry.getLabel(entry)` | 4.5 |
| Mac vs other, hydration | `Ctrl+K` first, then `⌘K`; no mismatch warning | 4.1, `usePlatform` |
| `mod+shift+k` on Mac | Parts are `["⇧","⌘","K"]`: the order comes from `getKeyParts` (`⌃ ⌥ ⇧ ⌘` then the key); the component does not reorder | `format-keys.ts:13-29` |
| Non-QWERTY layouts, IME | Display only; `getKeyDisplay` upper-cases the canonical key. Matching is the core's job and unchanged | 4.1 |
| `WithShortcut` child is text, Fragment or several nodes | No `aria-keyshortcuts`; the hint still follows in flow and is readable | 4.4 |
| `WithShortcut` child is a custom component that drops unknown props | Attribute silently missing; the hint is not `aria-hidden`, so the combination is still available to assistive tech. Test with a non-forwarding child | 4.4 |
| Child already has `aria-keyshortcuts` | Kept; not overwritten | 4.4 |
| Child already has `aria-describedby` | Hint id appended after a space; existing ids kept; no duplicate | 4.4 |
| Hint not rendered (`bar`, `disabled`, `visible={false}`) | No `aria-describedby`, no id in the DOM: no dangling reference | 4.4 |
| Mode changes while the wrapped element has focus or state | Child is the first fragment child at a fixed position: not remounted | 4.4 |
| Block or full-width child | Hint wraps below it; the app puts both in a flex row if needed (documented) | 4.4 |
| `prop` flips (`keys`, `appearance`) between renders | Hooks run unconditionally, order is fixed | 4.1, 4.4 |
| Hint in a clipped parent | In-flow, so it is clipped only if the parent clips its own content; no absolute positioning, no corner overlay | 4.4 |
| RTL | Logical margins flip (`margin-inline-start`) | 4.8 |
| Toggle controlled and uncontrolled together | `value` wins; the store is not touched | 4.6 |
| Toggle `modes=[]` | Renders nothing | 4.6 |
| Several providers | Each component reads its own registry through `useShortcutRegistry()` | 4.5 |
| Unmount while mode changes | No effects or timers in the components, nothing to clean | 4.2 to 4.6 |
| Key repeat | Not related (hints never handle keys) | none |
| `oklch` through Style Dictionary color transforms | Rewritten or rejected. Avoided: no value transforms (4.9). A string-exact test asserts `oklch(95% 0.024 83)`-style values survive | 4.9, stage 2 test |
| `--ls-bar-separator` without quotes | Invalid inside `content: var(...)`. The token carries its quotes; a test asserts the generated line | 4.9, stage 2 test |
| Tailwind or other reset sets `kbd` styles | `:where()` rules have 0 specificity and lose to a reset on the same element; our classes are on `ls-key`, not on the bare `kbd` element selector, and a Tailwind preflight does not style `kbd` colors | 4.8 |

## 10. Tests

Run with `bun test`. DOM tests call `setupDom` in `beforeAll` and `cleanupDom` in `afterAll` (`tests/dom.ts`). Existing
tests (`tests/core/**`, `tests/react/**`, `tests/core-env.test.ts`, `tests/smoke.test.ts`, `tests/dist/shared-core.test.ts`)
must keep passing; no existing test is edited.

| Stage | Tests |
|---|---|
| 1 | None (static page). `bun run lint` and `format:check` stay green with the `design/` handling. Manual check by the owner |
| 2 | All new tests must pass under a plain `bun test` on a clean checkout (CI runs `bun test` before `bun run build`, `ci.yml:30-32`): tests in `tests/tokens/` and `tests/styles/` call `buildTheme()` and `buildStyles()` in process and never read `dist/`; every new `tests/dist/*` file skips itself with a message when its `dist/` file is missing (same `existsSync` pattern as `tests/dist/shared-core.test.ts`), and the pack check also skips when the packer is missing. `tests/tokens/build-theme.test.ts` (no DOM): expected `--ls-*` names with the leading `--`, `oklch(` values unchanged (string-exact, `95%` form), the quoted `--ls-bar-separator` line, the three dark selector forms (`.dark`, `[data-ls-color-scheme="dark"]`, `[data-ls-color-scheme="auto"]` inside the `prefers-color-scheme: dark` media query) with identical dark declarations, the `[data-ls-color-scheme="light"]` block, block order, **no bare `@media (prefers-color-scheme)` block and no `:root:not` rule** (the media query appears only wrapping the `auto` selector), `color-scheme` in each block, the header comment, no unresolved `{...}` reference in the output; `tests/styles/contrast.test.ts` with `tests/helpers/oklch.ts` (oklch to sRGB, alpha compositing, contrast ratio; the pair list of section 7, both schemes, from `tokens.json`); `tests/dist/theme-css.test.ts` (reads built file; skips without `dist/`; runs for real under `bun run test:dist`) and the pack check that `theme.css` is in the pack output; the SD5 build logs no warning. Also confirm in this stage that `bun scripts/build-tokens.ts` works and that `check:package` passes (with the attw exclusion if needed) |
| 3 | `tests/react/hint/shortcut-hint.test.tsx` (DOM): nested `kbd` structure, `Ctrl+K` / `⌘K` with a platform stub (`tests/helpers/stub-platform.ts`), `label-and-keys`, no label, size/variant `data-*` and classes, `data-hide-below`, className and rest props, ref, invalid keys throw, renders in `disabled` mode; `shortcut-hint-ssr.test.tsx` (`renderToString`, no DOM, `Ctrl` on the server, hydration without mismatch); `tests/styles/styles-css.test.ts` (in process: calls `buildTheme()` and `buildStyles()`, not `dist/`): every selector is `:where`-wrapped, every `var(--ls-*)` used exists in the `buildTheme()` output; `buildStyles` concatenation follows `STYLE_FILES` order (stage 3: `base` then `hint`) and throws on a listed missing file; styles.css pack check (skips without `dist/` or the packer) |
| 4 | `tests/react/hint/shortcut-badge.test.tsx` (main key only, long key name, same hooks; `aria-label` and `title` hold the full combination, `Ctrl + K` with the platform stub and `⌘ + K` on Mac, a caller `aria-label` wins, `role="img"`; renders in `disabled`); `tests/react/hint/with-shortcut.test.tsx`: output is exactly the child in `bar` and `disabled` (innerHTML equal to a render of the bare child, no wrapper), hint as the following sibling only in `inline`, `visible={false}`, child not remounted on mode change (same DOM node, input value and focus kept), `aria-keyshortcuts` injection and non-overwrite, `aria-describedby` injection (points at the hint's id, which exists in the DOM; merge with an existing value appends and keeps the old ids; no duplicate id; caller-provided `ariaKeyShortcuts={false}` skips it; absent in `bar`, `disabled` and `visible={false}` with no id left in the DOM), stable `useId` id between `renderToString` and hydration (same id on server and client, no mismatch warning), non-element child, non-forwarding custom child (hint present and not `aria-hidden`), badge appearance, hook order stable when props flip; SSR/hydration with a stored `inline` mode |
| 5 | `tests/react/bar/select-bar-entries.test.ts` (no DOM); `shortcut-bar.test.tsx`: renders only in `bar` mode, labeled entries, `scopes`, updates when a scope is pushed or a shortcut unregisters (live registry), empty state `null`, no subscription in `inline`, `aria-labelledby`, two providers; SSR test |
| 6 | `shortcut-mode-toggle.test.tsx`: uncontrolled writes the store and persists through the storage adapter, controlled, `modes`, `labels` fallback, `aria-pressed`, `data-active-mode` and `data-option`, keyboard activation (Enter, Space), stays rendered in `disabled`; SSR test |
| 7 | `tests/dist/` checks: `exports` resolves both CSS files and the react entry exports the 5 components; end-to-end test with `ShortcutProvider`, `useShortcut`, `WithShortcut`, `ShortcutBar` and the toggle together in the three modes; bundle size record |

Also run in every stage: `bun run typecheck`, `bun run lint`, `bun run format:check`; from stage 2 `bun run build` and `bun run check:package`.

## 11. Technical decisions

✅ Taken:

- ✅ Comparison page is static HTML and CSS with a few lines of JS, in `design/style-comparison/`. It is outside `src/` and
  outside `files`, so it can never be published; it is excluded from eslint and prettier. No build, no dev server, no
  dependency: the owner opens the file. It uses the final `ls-*` class names and `--ls-*` variable names, so the chosen
  variant is promoted into `tokens.json` rather than redrawn.
- ✅ Components live in topic folders `src/react/hint/` and `src/react/bar/` (plus `shared/`), each with `types/` and `constants/`,
  per `AGENTS.md`. The existing flat `src/react` is not reorganized.
- ✅ `forwardRef` on every component that has a root element (works on React 18 and 19; no `ref` as a prop, which is 19 only).
  `WithShortcut` has no root, so no ref.
- ✅ `WithShortcut` is a fragment with the child first and the hint as a conditional following sibling. Reason: it keeps the
  requirement "disabled leaves no trace" literally, adds no layout box, and the child keeps a fixed tree position so it never
  remounts. (The earlier reason against this, "tree shape changes", does not hold.) Corner placements are deferred.
- ✅ No `ignoreMode`: a library-placed hint always obeys the mode.
- ✅ `usePlatform()` is always called, never conditionally.
- ✅ The inline hint is not `aria-hidden`.
- ✅ Invalid `keys` throws in render (consistent with `useShortcut`).
- ✅ Small-screen behavior is CSS only (SSR-safe, no `matchMedia`), one hook: `data-hide-below`.
- ✅ Disabled, bar and non-shown hints inject no `aria-keyshortcuts` (accessibility standard: "disabled means absent").
- ✅ Style Dictionary 5 with a custom format, explicit `--ls-` names, no value transforms, no token references, dark values through
  `$extensions`; confirmed under Bun in stage 2 before building on it.
- ✅ Two CSS files (`theme.css`, `styles.css`), `:where()` for zero specificity, no `@layer`, no Tailwind. `color-scheme` is set in every scheme block.
- ✅ `WithShortcut` describes a shortcut, it does not register one.
- ✅ The bar is split into a mode gate and a content part so `inline` and `disabled` hold no registry subscription.
- ✅ The toggle is not hidden in `disabled` mode and has no default prose (labels fall back to mode ids).
- ✅ 0.1 API kept small: no `platform` prop, no bar `max` / `filter` / `includeUnlabeled`, no `position="top"`, no `placement`
  (every prop is public from 0.1.0; adding later is not breaking, removing is).
- ✅ Contrast test and oklch helper in stage 2; packaging fallback (attw exclusion) and a tarball check planned up front.
- ✅ No new dependency, no UI SDK; React 18 and 19 both supported (no 19-only APIs: no `use`, no ref-as-prop, no `<Context>` as provider).

✅ Decided by the owner on 2026-12-07 (Q1 to Q7; the whole plan still needs the owner's yes before stage 1):

- ✅ **Q1, small-screen default.** `hideBelow` defaults to `"touch"` (coarse pointer, no hover) for `WithShortcut` and the bar, and to
  `"never"` for the standalone `ShortcutHint` and `ShortcutBadge`. `sm` / `md` / `lg` and `never` stay as props. Detecting the first
  physical keydown to reveal hints is deferred to 0.2 (section 13). Known limitation, for the README: a tablet with a Bluetooth keyboard
  and no mouse may report a coarse pointer and stay hidden; `hideBelow="never"` fixes it.
- ✅ **Q2, inline hint position.** Only the in-flow `end` placement in 0.1; no position prop; corner placements deferred.
- ✅ **Q3, `WithShortcut` structure.** Fragment, child first, hint a conditional following sibling, no wrapper; literally nothing
  in the DOM in `bar` and `disabled`.
- ✅ **Q4, dark mode (changed from the proposal).** Explicit, light by default. Supported signals: `.dark` on an ancestor (Tailwind and
  shadcn convention, works for nested dark sections), `[data-ls-color-scheme="dark"]`, and `[data-ls-color-scheme="auto"]`, which follows
  `prefers-color-scheme` only when the app asks. No signal means light. README precedence: explicit attribute (`light` or `dark`) beats
  `.dark`, which beats `auto` (3.3).
- ✅ **Q5, `ShortcutBadge`.** The single-key square, and it carries an `aria-label` (and `title`) with the full combination, for example
  "Ctrl + K" (4.3, 7).
- ✅ **Q6, no built-in text.** Bar `label` prop, toggle `labels` prop, entry labels through `registry.getLabel` and `resolveLabel`, so i18n
  works through props. Documented in the README task (stage 7).
- ✅ **Q7, `disabled` mode.** Option (a): standalone hint, badge and toggle always render, including in `disabled`. Only `WithShortcut` and
  the bar obey the mode. The toggle `modes` prop stays.

## 12. Coordination with the plan

- Phase 3 of `agent-os/plan.md` ("Components + `tokens.json` to `theme.css`"), scope of 0.1.0 option 1: `ShortcutHint`,
  `ShortcutBadge`, `WithShortcut`, contextual bar, toggle, industrial `theme.css`. Decisions C4 (one theme, `industrial`,
  minimal variables) and the "Styling: layers" section apply.
- Semver: additive, `0.x`, no breaking change. Public surface added: 5 components, 6 types, 2 CSS subpaths, the `--ls-*`
  variables, `data-slot` values and `ls-*` classes (3.3, 3.4).
- Packaging: two new `exports` entries (`./theme.css`, `./styles.css`, plain string values, no `types` condition); `files` unchanged
  (`dist`); `sideEffects: ["**/*.css"]` already covers CSS; one new devDependency (`style-dictionary`); `peerDependencies`
  unchanged; no runtime dependency. Proof: `publint` expected clean; `attw --pack . --profile node16` may flag the CSS subpaths, so the
  fallback `--exclude-entrypoints ./theme.css ./styles.css` is planned in stage 2; `tests/dist` checks that both CSS files are in the
  `npm pack` output. Bundle: components enter only the `react` entry (React is external); the `core` entry is unchanged; CSS is a
  separate opt-in file. Record the `dist/react/index.js` size before and after in stage 7 (target: no `core` growth).
- Phase 4 (demo) and phase 5 (publish, versioning in `dev` with a tag) are untouched. The comparison page may later seed the demo
  (kept outside `src/`).
- Privacy: nothing from the plan's privacy list is used. The look is rewritten from design values only (colors, radii, sizes) with
  `ls-*` names; no Lanzate source code, routes, model names, prices, customers or URLs. Demo text on the comparison page is invented
  ("New item", "Search", "Save"). The word "Lanzate" appears only as the brand (docs, `package.json` author), and the pre-release
  `lanzate` search will list the files of this spec.

## 13. Out of scope

Help dialog; SCSS, Tailwind v4 `@theme` and `tokens.ts` outputs; `minimal` and `shadcn` themes (the comparison page only draws
them, as options); collision detection or portals; animations and enter/exit transitions; roving tabindex or arrow-key
navigation in the bar and toggle; registering shortcuts from `WithShortcut`; built-in text or fonts; i18n; a bare `prefers-color-scheme` block that darkens the page without an app signal (Q4); the demo site and GIFs (phase 4); registry changes of any kind; Vue or Svelte adapters.

Deferred from 0.1 (candidates for 0.2, each is purely additive): `platform` prop on the components, bar `max`, `filter` and
`includeUnlabeled`, bar `position="top"`, the `placement` prop with corner placements (`top-end`, `bottom-end`, `top`, `start`),
a positioned container mode for `WithShortcut`, and detection of the first physical keydown to reveal hints on touch-first devices (Q1: until then, a tablet with a Bluetooth keyboard and no mouse may report a coarse pointer and stay hidden, and `hideBelow="never"` fixes it).

## Changes from review 1

1. Blocking, wrapper contradicts "no trace": `WithShortcut` is a fragment, child first, hint a conditional following sibling; `bar` and
   `disabled` leave exactly the user's element; only in-flow `end` placement in 0.1; corners deferred; Q3 reframed with a recommendation
   for (A) and the literal "no trace" as default (3.1, 4.4, 6, 9, 11).
2. Standalone hint and badge in `disabled`: new owner question Q7 with recommendation "always render"; `ignoreMode` dropped (3.1, 4.2, 11).
3. eslint and prettier for `design/`: add `design/**` to eslint `ignores` and `design` to `.prettierignore`; `tokens/` and `scripts/` stay
   formatted; section 5 corrected, stage 1 task added.
4. (a) `usePlatform()` is called unconditionally (4.1; the `platform` prop is cut anyway); (b) the inline hint is not `aria-hidden`;
   forwarding requirement documented and tested with a non-forwarding child (4.4, 9, 10).
5. Contrast test and oklch helper moved to stage 2; ratios shown on the stage 1 page or README (7, 10).
6. Packaging proof: attw `--exclude-entrypoints` fallback planned, `tests/dist` pack check for both CSS files, `exports` CSS values are
   plain strings with no `types` condition, `sideEffects` fine as is (3.2, 5, 12).
7. Style Dictionary 5: explicit `--ls-` names in the custom format, quoted `--ls-bar-separator` value with a test, no token references
   (dark `$extensions` literals only), SD5 under Bun confirmed in stage 2 first with a node fallback, `import.meta.main` noted, string-exact
   `oklch` test kept (4.9, 9, 10).
8. `hideBelow`: one hook only, the `data-hide-below` attribute; the `ls-*--hide-below-*` classes are removed; `"touch"` documented as not a
   width (3.1, 3.4, 4.8).
9. Surface cut: `platform` prop, bar `max` / `filter` / `includeUnlabeled`, `position="top"` and the `placement` prop removed from 0.1 and
   listed as deferred (3.1, 13). `ShortcutModeToggle.modes` is kept (small, needed to offer a subset); say if it should go too.
10. `data-mode` removed from the bar and the wrapper; toggle uses `data-active-mode` on the root and `data-option` on options (3.4).
11. Estimate raised to 6 to 7 working days plus owner turnaround; stages 3 and 6 split (seven stages now); stage 5 no longer parallel
    (see `tasks.md`).
12. `color-scheme` added to every generated scheme block; the dark declarations come from one source for the media query and the attribute
    selector (3.3, 4.9).
13. The key gap comes from CSS (`gap` on `.ls-keys`), not from whitespace, so SSR and client text are identical (4.1).

## Changes from review 2

R2-1. `styles-css.test.ts` calls `buildTheme()` and `buildStyles()` in process, never `dist/`; every new `tests/dist/*` file uses the
`existsSync` skip with a message; the pack check uses `bun pm pack --dry-run` or `npm pack` and skips when the packer is missing (5, 10).
R2-2. The bar passes `entry.keys`; `useKeyParts` takes a string only; `keys: string` stays the public contract (4.1, 4.5).
R2-3. 4.2, 4.3 and the review-1 box say "default until the owner answers Q7"; Q7 now covers the standalone hint, the badge and the
toggle, with three options (4.2, 4.3, 4.6, 6, 11).
R2-4. `buildStyles()` uses the explicit ordered `STYLE_FILES` list, extended per stage, never a directory read; a listed missing file
throws (4.8, 4.9, 5, 10).
R2-5. The contrast pair list is defined (including `toggle-active-fg` on `toggle-active-bg`, outline key on surface, muted on bar, focus
on surface); the helper composites the translucent bar background over the surface (7, 10).
R2-6. `$type` per token stated; pure CSS-string tokens have no `$type` (no `shadow` object type); SD5 must build with no warning (4.9, 10).
R2-7. `aria-keyshortcuts` for `mod` is `Control+K` on non-Mac and `Meta+K` on Mac; section 8 notes it changes after mount with the visible hint (7, 8).
R2-8. Q2 states that accepting (a) means no position prop in 0.1 (11); the stage 1 gate repeats it (`tasks.md`).
R2-9. The layout shift when a stored `inline` mode appears after hydration is documented in section 8 and in the stage 7 README task.

## Changes from owner decisions

O-1. Q1 decided: defaults `"touch"` (WithShortcut, bar) and `"never"` (hint, badge); first-keydown detection and its limitation in 4.8, 11 and 13.
O-2. Q2 and Q3 decided: `end` only, fragment, no wrapper, no corners (11).
O-3. Q4 changed: explicit dark, light default, `.dark` plus `data-ls-color-scheme` `dark` and `auto`, no bare media block; sections 3.3, 4.9, 6, 7, 8, 10, 11, 13 updated, precedence documented.
O-4. Q5 decided: single-key square with `aria-label` and `title` holding the full combination (3.1, 3.4, 4.1, 4.3, 7, 10).
O-5. Q6 decided: no built-in text (3.1, 4.5, 4.6, 11).
O-6. Q7 decided: option (a) (4.2, 4.3, 4.6, 6, 11).
