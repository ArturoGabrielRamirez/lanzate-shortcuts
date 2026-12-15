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

## Owner changes after stage 1 feedback (2026-12-07)

The owner saw the components in their real app and approved four changes. The "Plan approved" line of `tasks.md` stays. No library code is touched by this note; these are spec and task changes only.

1. **Q2/Q3 partly reversed: the `placement` prop is back on `WithShortcut`.** `"end"` stays the default (in flow, fragment, no wrapper). New corner values `"top-start" | "top-end" | "bottom-start" | "bottom-end"` overlay a single-key badge on a corner of the element (the key letter pinned to the bottom-right of nav links and icon buttons). Corners need a positioned box, so the "no trace" rule is relaxed **only for corner placements**: see 4.4 and decision Q8 (✅ option A, decided). `end` keeps the literal "disabled leaves nothing".
2. **`ShortcutBar` `position`** gains `"bottom-start"` and `"bottom-end"` (3.1, 4.5, 4.8). All placement is plain `:where()` CSS keyed by `data-position`; `"static"` applies none; users can override or drop it.
3. **Bar layout**: each entry can stack the key cap above its label (`layout="stacked"`, `data-layout`), a typed prop plus CSS (Q9, ✅ decided, 4.5).
4. **Toggle look**: the segmented control (neutral bordered container, active option filled with the accent) is the target look for `ShortcutModeToggle` (4.6, 6). A compact cycle icon button is a deferred idea (13).

5. **Owner decisions of 2026-12-07 on the new questions (both ✅ decided, no open questions left).** Q8 = option A: the wrapper is always present while a corner placement is used, in every mode (`bar`, `inline`, `disabled`, `visible={false}`); "disabled leaves no trace" holds only for `placement="end"`, and the README documents it. Q9 = a typed `layout` prop on `ShortcutBar` (`"inline" | "stacked"`, default `"inline"`). The note stays that a later-chosen wrapper must be inert (no hint, no ARIA, no id, zero-specificity styles).
6. **Design values (owner, 2026-12-07).** **Superseded by item 14: the active toggle text is white.** (Was: dark on coral.) Lanzate's buttons and toggle options use a 4px radius; this is a design value only (nothing is copied from Lanzate code) and applies to the toggle options and any button-like part, while the overall `--ls-radius` pick of stage 1 is unchanged.

Estimate impact: stage 4 +0.5 day, stage 5 +0.25 day.

### Owner decisions of 2026-12-07 (second round: style pick and two more mode controls)

The "Plan approved" line of `tasks.md` stays and the stage 1 `Status` line is not touched. Spec and task changes only; no library code.

7. **Variant A is the chosen style** (the "industrial" variant of the stage 1 page: cream surface, near-black text, coral accent, mono key caps). Stages 2 and 3 take their token values from `design/style-comparison/variants/a-industrial.css`, rewritten into `tokens/tokens.json` (nothing else is picked or mixed).
8. **Two more components next to `ShortcutModeToggle`, all three on one private hook.** `ShortcutModeCycle` (one button that moves to the next mode each click) and `ShortcutModeSelect` (a native `<select>`). The library now has **seven** components. All three call the private hook `useModeControl` (4.6a), which wraps `useHintMode` and the controlled `value` / `onChange` rule, in its own file. A custom popover menu is deferred to 0.2; the `createPopup` of the UI SDK is a reference only (the UI SDK is not a dependency, see memory note and 13).
9. **Default icons for the cycle button** are three tiny inline SVGs **drawn by us** (keyboard for `bar`, eye for `inline`, struck-through keyboard for `disabled`), in `src/react/mode/icons/` with their own `types/` and `constants/`. They are not copied from lucide or any icon set, are `aria-hidden`, and `icons` overrides them (4.6c). New icon size and stroke variables (3.3).
10. **Q7 option (a) applies to all three controls**: toggle, cycle and select always render, including in `disabled` (they are what brings the hints back).
11. **Look rules taken from the owner's real toggle, to be used in stages 2 (tokens) and 6 (`toggle.css`)**: tray background = the muted background, `gap` 4px, 1px border, `padding` 4px, **square options** (radius 0, supersedes the 4px option radius of item 6 for the toggle options; 4px stays for any other button-like part), the **selected option shows a 6px square mark before its label (the mark stays)**, `letter-spacing: 0.05em`. All of them are variables (3.3) and rules in 4.8.

Estimate impact: stage 6 +0.5 day (0.5 to 1 day); total 7.5 to 8.5 days (was 7 to 8).

12. **Stage 6 is split in two stages and two PRs (owner, 2026-12-07).** **Stage 6a**: the private hook `useModeControl` and `ShortcutModeToggle`, with the look rules recorded in `toggle.css` (branch `feature/shortcut-mode-toggle`). **Stage 6b**: `ShortcutModeCycle`, `ShortcutModeSelect` and the three drawn icons (branch `feature/shortcut-mode-cycle-select`, depends on 6a). Stage 7 depends on 6b. Stage numbers are not renumbered; total estimate stays about 7.5 to 8.5 days. Where this spec says "stage 6" for the toggle, the hook or `toggle.css`, read 6a; for the cycle, select and icons, read 6b.
13. **Two look decisions confirmed by the owner.** (a) The cycle button in `disabled` mode uses Lanzate's destructive color (light `oklch(0.577 0.245 27.325)`, dark `oklch(0.704 0.191 22.216)`, exact values), through the new variable `--ls-cycle-disabled-fg` (3.3, 4.8). (b) The toggle options are square (radius 0, `--ls-toggle-option-radius`); key caps and button-like parts keep 4px.
14. **Third round (owner, 2026-12-07): white active text, muted fix, icon stroke, confirmed values.** (a) `--ls-toggle-active-fg` is **white** (as in the owner's app and variant A), in both schemes; this replaces every earlier "dark" decision (3.3, 4.8, 6, 7, 11, 13). The pair is a **documented brand exception** to the 4.5:1 text rule (about 3.11:1 light, 2.88:1 dark); it stays overridable through the variable and the contrast test asserts the known value instead of 4.5:1. (b) Light `--ls-color-muted` is `oklch(0.54 0.013 58.071)` (the app's 0.55 gives 4.33:1 on its own tray; 0.54 passes 4.5:1). (c) `--ls-icon-stroke` is `2px`. (d) Values confirmed against the app: corner offset `-4px`, stack gap `2px`, icon sizes `14px` (sm) and `16px` (md), toggle padding `4px`, border `1px`.

### Owner decisions of 2026-12-07 (fourth round: a standalone tooltip)

The "Plan approved" line of `tasks.md` stays and no `Status` line is touched. Spec and task changes only; no library code.

15. **New component `ShortcutTooltip`, its own thing, decoupled from the hint modes (new stage 4b, branch `feature/shortcut-tooltip`, after stage 4).** A hover and keyboard-focus tooltip with a title (`label`, always shown) and, when `keys` is given, the shortcut next to it as a `ShortcutHint`. It does **not** read the hint mode: it shows label and keys in `bar`, `inline` and `disabled` alike (owner decision: one tooltip at a time, not noisy; if an app does not want it, it does not render it). Pure CSS positioning (`top` or `bottom`), no collision handling, no portal; the limit is documented, and apps that already own a full tooltip (like the owner's app) put a standalone `ShortcutHint` inside their own tooltip content, which also works in every mode. Dismissible, hoverable and persistent (WCAG 1.4.13), `role="tooltip"` plus `aria-describedby`, `aria-keyshortcuts` on the child when `keys` is given. Touch: shows on focus only; `hideBelow` does not apply. Spec: 3.1, 3.3, 3.4, 4.10 (behavior), 4.8, 5, 6, 7, 8, 9, 10, 11 (T1 to T4), 12, 13. The library now has **eight** components and 18 exported types. Estimate impact: +0.75 day (stage 4b); total 8.25 to 9.25 days. Stage 7 depends on 4b and 6b.
16. **Tooltip look values read from the owner's app (2026-12-07, closes T5).** The owner asked to read the real values instead of guessing (design values only, nothing copied): coral background, white text, radius 4px, padding `0.375rem 0.75rem`, font size `0.75rem` with `text-wrap: pretty` (fills the lines up to the max width), an arrow (10px square rotated 45 degrees, 2px radius, same coral), z-index 150 as a variable, default hover delay 0, side offset 10px, no shadow, a measured enter (340ms, 6px, scale and small rotation) and exit (130ms), `prefers-reduced-motion: reduce` only a fade (2026-12-08 measurement in 3.3 and 4.8). This replaces the proposals of item 15 (delay 300, no arrow, smaller padding, z 60). Spec: 3.3, 4.8, 4.10, 10 (row 4b), 11 (T4, T5), 12, 13.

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
`lanzate-shortcuts/react`: `ShortcutHint`, `ShortcutBadge`, `WithShortcut`, `ShortcutBar`, `ShortcutTooltip` (standalone hover and focus tooltip, independent of the hint mode) and three mode controls
(`ShortcutModeToggle`, `ShortcutModeCycle`, `ShortcutModeSelect`, eight components in total, style = variant A). The three controls share one private hook, `useModeControl`.

Not built: help dialog, SCSS / Tailwind / TS token outputs, `minimal` and `shadcn` themes, collision-aware
positioning (no JS measuring, so corner badges and tooltips can be clipped by `overflow: hidden` ancestors), a tooltip engine (collision, flip, portal, controlled `open`, rich content), arrow-key navigation, animations (except the tooltip fade), built-in text or fonts, any runtime dependency.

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
| Variant A has only a demo tooltip (`.demo-tip::after`, dark text-colored background, hover and `:focus-within`), not a library one; it is not a source of values for the real tooltip | `design/style-comparison/variants/a-industrial.css:487-512` | The tooltip values come from the owner's real app tooltip (design values only, nothing copied; decision T5 in 11) and are listed in 3.3; only the label-to-hint gap, the key-cap border, the travel and the durations are still proposals |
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
/** Where the hint goes. "end" is in flow after the element (fragment, no wrapper). Corners overlay a badge (4.4, Q8). */
export type WithShortcutPlacement = "end" | "top-start" | "top-end" | "bottom-start" | "bottom-end"; // default "end"

/**
 * With `placement="end"` (default): no wrapper element, so no rest props and no ref of its own. The ref of the child stays
 * on the child. The hint is a following sibling of the child, in flow.
 * With a corner placement: the child and the hint are wrapped in one positioned `<span data-slot="with-shortcut">` (4.4, Q8).
 */
export interface WithShortcutProps {
  keys: string;
  label?: string | undefined;
  /** The element the hint describes. Rendered first and unchanged apart from `aria-keyshortcuts` and `aria-describedby` (see 4.4). */
  children: ReactNode;
  /**
   * Default "end". A corner value overlays the hint on that corner of the element (logical: "start" and "end" flip in RTL).
   * Corner placements always render the single-key badge: `appearance` and `content` are ignored for them.
   */
  placement?: WithShortcutPlacement | undefined;
  /** Corner placements only: class for the wrapper span (layout of the box is the app's business). Ignored for "end". */
  wrapperClassName?: string | undefined;
  /** "hint" = key cap(s), "badge" = compact single-key square. Default "hint". Only for placement "end"; corners always use the badge. */
  appearance?: "hint" | "badge" | undefined;
  content?: HintContent | undefined; // only for placement "end" and appearance "hint"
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
/**
 * "bottom" = fixed, bottom center (default); "bottom-start" = fixed, bottom-left (bottom-right in RTL);
 * "bottom-end" = fixed, bottom-right (bottom-left in RTL); "static" = no positioning at all, normal flow.
 */
export type ShortcutBarPosition = "bottom" | "bottom-start" | "bottom-end" | "static";
/** "inline" = label and keys on one row (default); "stacked" = key cap on top, label below it (Q9). */
export type ShortcutBarLayout = "inline" | "stacked";
/** "subtle" = the dimmed look (default, documented brand exception to 4.5:1); "normal" = full muted color, meets 4.5:1. */
export type ShortcutBarTone = "subtle" | "normal";

export interface ShortcutBarProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Muted heading on the left (plain text from the app, no default). Omitted: no heading and no divider. */
  label?: ReactNode;
  /** Only entries whose scope is in this list. Default: every active shortcut. */
  scopes?: readonly string[] | undefined;
  position?: ShortcutBarPosition | undefined; // default "bottom"
  layout?: ShortcutBarLayout | undefined; // default "inline" (Q9)
  tone?: ShortcutBarTone | undefined; // default "subtle" (owner, 2026-12-08)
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

// ---- ShortcutModeCycle (owner, 2026-12-07) ----
/** Icons per mode (a node, usually an SVG). Overrides the built-in drawn icons; a missing entry keeps the default. */
export type ShortcutModeIcons = Partial<Record<HintMode, ReactNode>>;

export interface ShortcutModeCycleProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children" | "value" | "onChange" | "type"> {
  /** Controlled mode. Default: the registry's hint mode (`useHintMode`). */
  value?: HintMode | undefined;
  /** Called with the next mode on each click, in controlled and uncontrolled use. */
  onChange?: ((mode: HintMode) => void) | undefined;
  /** Modes to cycle through, in order. Default: `HINT_MODES` (bar -> inline -> disabled -> bar). */
  modes?: readonly HintMode[] | undefined;
  /** Accessible name per mode (what the button says it is now). Text from the app (Q6); missing entries fall back to the mode id. */
  labels?: Partial<Record<HintMode, ReactNode>> | undefined;
  /** Overrides the default icons per mode. */
  icons?: ShortcutModeIcons | undefined;
  size?: HintSize | undefined;
}
export const ShortcutModeCycle: ForwardRefExoticComponent<ShortcutModeCycleProps & RefAttributes<HTMLButtonElement>>;

// ---- ShortcutModeSelect (owner, 2026-12-07) ----
export interface ShortcutModeSelectProps
  extends Omit<ComponentPropsWithoutRef<"select">, "children" | "value" | "defaultValue" | "onChange" | "size"> {
  value?: HintMode | undefined;
  onChange?: ((mode: HintMode) => void) | undefined;
  modes?: readonly HintMode[] | undefined;
  /** Option text per mode. Plain text, because an `<option>` cannot hold elements. Missing entries fall back to the mode id. */
  labels?: Partial<Record<HintMode, string>> | undefined;
}
export const ShortcutModeSelect: ForwardRefExoticComponent<ShortcutModeSelectProps & RefAttributes<HTMLSelectElement>>;

// ---- ShortcutTooltip (owner, 2026-12-07, stage 4b) ----
/** "top" = above the element (default), "bottom" = below it. Pure CSS; no flip when there is no room (4.10). */
export type ShortcutTooltipPlacement = "top" | "bottom";

/**
 * A hover and keyboard-focus tooltip for one element. It is independent of the hint mode: it never calls `useHintMode`,
 * so it shows in `bar`, `inline` and `disabled` alike. It wraps the child in one positioned `<span data-slot="tooltip">` (4.10).
 * No rest props and no ref (only `className` for the wrapper), like the corner wrapper of `WithShortcut`.
 */
export interface ShortcutTooltipProps {
  /** Title text, always shown. Plain text from the app (no built-in text, Q6). */
  label: string;
  /** When present, the shortcut is shown next to the label as a standalone `ShortcutHint`, and the child gets `aria-keyshortcuts`.
   * Absent (or `""`): label only, no hint and no `aria-keyshortcuts`. This is the "render without keys" form; there is no second prop.
   * An invalid string throws (error boundary), as in `ShortcutHint`. */
  keys?: string | undefined;
  /** The element described: one React element that forwards `aria-describedby`, `aria-keyshortcuts` and its other props to its root. */
  children: ReactElement;
  placement?: ShortcutTooltipPlacement | undefined; // default "top"
  /** Milliseconds before the tooltip opens on pointer hover. Keyboard focus opens it at once. Default 0 (instant, as the owner's app); a positive value delays it. Closing is immediate. */
  delay?: number | undefined;
  size?: HintSize | undefined; // default "md"; also the size of the inner hint
  /** Class for the wrapper span (appended after `ls-tooltip`). */
  className?: string | undefined;
}
export function ShortcutTooltip(props: ShortcutTooltipProps): ReactElement;
```

The `...Props` types and the four option types (`HintContent`, `HintSize`, `HintVariant`, `HintHideBelow`) plus
`ShortcutBarPosition`, `ShortcutBarLayout`, `ShortcutBarTone`, `WithShortcutPlacement`, `ShortcutModeIcons` and `ShortcutTooltipPlacement` are exported as types. Everything else is private (not in the barrel),
including `useModeControl` (4.6a). Apps that want their own control build it on the public `useHintMode` and `HINT_MODES` (stage 7 README).
Export count: 8 components and 18 types (5 `...Props` before the mode controls grew, plus `ShortcutModeCycleProps` and `ShortcutModeSelectProps` = 7, plus `ShortcutTooltipProps` = 8; the 4 option types; `ShortcutBarPosition`, `ShortcutBarLayout`, `ShortcutBarTone`, `WithShortcutPlacement`, `ShortcutModeIcons`, `ShortcutTooltipPlacement` = 6; 8 + 4 + 6 = 18; the previous 15 plus the two tooltip types plus `ShortcutBarTone`). The native `size` attribute of `<select>` is omitted from `ShortcutModeSelectProps` on purpose (the select has no `HintSize`; the owner asked for none).

Deferred (not in 0.1, listed in 13 so they are not forgotten): `platform` prop, bar `max` / `filter` / `includeUnlabeled`,
`position="top"`, anchor-positioned corners without a wrapper, a custom popover menu for the mode (0.2), a full tooltip engine (collision, flip, portal, controlled `open`, rich content, 0.2 or later). (The compact cycle button is no longer deferred: it is `ShortcutModeCycle`.)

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
| Inline hint and badge | `--ls-hint-offset`, `--ls-hint-corner-offset` (how far a corner badge sits from the corner; may be negative so it overhangs; default `-4px`, confirmed against the owner's app), `--ls-badge-size` |
| Bar | `--ls-bar-bg`, `--ls-bar-fg`, `--ls-bar-border`, `--ls-bar-blur`, `--ls-bar-shadow`, `--ls-bar-offset`, `--ls-bar-z`, `--ls-bar-stack-gap` (space between key and label when `layout="stacked"`; `2px`), `--ls-bar-separator` (a CSS string, value includes the quotes: `"\"·\""` in JSON); stage 5 adds the rest of the bar look, all `rem` or `em` units: `--ls-bar-frame-border`, `--ls-bar-label-fg`, `--ls-bar-separator-color`, `--ls-bar-inline-separator-color`, `--ls-bar-key-fg`, `--ls-bar-key-border`, `--ls-bar-key-sep-color` (colors, translucent, light and dark), `--ls-bar-padding`, `--ls-bar-radius`, `--ls-bar-label-opacity` (number), and the 9 new ones: `--ls-bar-label-gap` (`0.75rem`), `--ls-bar-separator-gap` (`0.625rem`), `--ls-bar-entry-font-size` (`0.75rem`), `--ls-bar-stack-item-gap` (`1.1875rem`), `--ls-bar-stack-label-font-size` (`0.5625rem`), `--ls-bar-stack-label-max-inline-size` (`5rem`), `--ls-bar-key-height` (`1rem`), `--ls-bar-key-padding-x` (`0.25rem`), `--ls-bar-label-letter-spacing` (`0.025em`), plus the base token `--ls-font-sans` (`system-ui, sans-serif`, entry labels) |
| Toggle (also used by the cycle button and the select) | `--ls-toggle-bg` (the muted background, owner's tray), `--ls-toggle-active-bg`, `--ls-toggle-active-fg` (**white** in both schemes, owner 2026-12-07; a documented brand exception to 4.5:1, see 7), `--ls-toggle-gap` (4px), `--ls-toggle-padding` (4px), `--ls-toggle-border-width` (1px), `--ls-toggle-option-radius` (0, square options), `--ls-toggle-mark-size` (6px, the square mark before the selected label), `--ls-toggle-letter-spacing` (0.05em), `--ls-toggle-radius` (`0`, the tray, variant A; see 4.8), and the six added in stage 6a (all `rem`): `--ls-toggle-option-padding-x` (`0.625rem`), `--ls-toggle-option-padding-y` (`0.375rem`), `--ls-toggle-option-padding-x-sm` (`0.5rem`), `--ls-toggle-option-padding-y-sm` (`0.25rem`), `--ls-toggle-option-gap` (`0.375rem`, space between the mark and the label), `--ls-toggle-touch-size` (`2.75rem`, minimum option height under `pointer: coarse`). The bare `0` of the two radius tokens is valid only in `border-radius` (an existing test asserts it); do not use them in `calc()` |
| Mode icons (cycle button) | `--ls-cycle-disabled-fg` (destructive color of the cycle icon and border while the mode is `disabled`; light `oklch(0.577 0.245 27.325)`, dark `oklch(0.704 0.191 22.216)`, owner 2026-12-07), `--ls-icon-size-sm` (`14px`), `--ls-icon-size-md` (`16px`) (the drawn SVGs; `md` also sets the cycle button content), `--ls-icon-stroke` (`2px`, stroke width of the SVGs, applied by CSS, so the app can change it). Light `--ls-color-muted` is `oklch(0.54 0.013 58.071)` (owner 2026-12-07; passes 4.5:1 on the toggle tray) |
| Tooltip (`ShortcutTooltip`, stage 4b; **values read from the owner's app tooltip on 2026-12-07 (T5 decided)**, design values only; two are still proposals (the label-to-hint gap and the key border), marked "proposal") | `--ls-tooltip-bg` (coral: **the same literal as `--ls-color-accent` in each scheme**; no token reference, the value is copied), `--ls-tooltip-fg` (**white**; same brand exception as the active toggle text, see 7), `--ls-tooltip-radius` (`0.25rem`, 4px), `--ls-tooltip-padding-x` (`0.75rem`, 12px), `--ls-tooltip-padding-y` (`0.375rem`, 6px), `--ls-tooltip-font-size` (`0.75rem`, 12px; used for every `size`, the `size` prop only scales the inner hint; text uses `text-wrap: pretty`), `--ls-tooltip-max-inline-size` (`20rem`, the widest the bubble gets; it is also the symmetric inset that centers the bubble by layout, 4.8), `--ls-tooltip-offset` (`10px`, the distance between the element and the bubble, equal to the arrow height; it must carry a unit, because it is added to lengths inside `calc()`, so `0` alone is invalid), `--ls-tooltip-arrow-size` (`10px`, side of the square arrow, rotated 45deg), `--ls-tooltip-arrow-radius` (`2px`), `--ls-tooltip-arrow-inset` (`2px`, how far the arrow center sits inside the bubble edge; the tip then stays about 5px from the element), `--ls-tooltip-z` (`150`, `number`, the owner's app value; well above `--ls-bar-z` which is 50, so it is above everything the library renders), `--ls-tooltip-gap` (`0.5rem`, between the label and the hint, **proposal**), `--ls-tooltip-key-border` (a white at about 60% alpha, e.g. `oklch(1 0 0 / 60%)`, the border of the key caps on the coral background, **proposal**; the key background inside the tooltip is `transparent` and its text is `--ls-tooltip-fg`, set locally by `tooltip.css`), `--ls-tooltip-travel` (`0.375rem`, 6px, the enter and exit movement), `--ls-tooltip-enter-duration` (`340ms`), `--ls-tooltip-enter-easing` (`cubic-bezier(0.2, 0.9, 0.3, 1)`), `--ls-tooltip-enter-scale-from` (`0.92`), `--ls-tooltip-enter-scale-peak` (`1.03`, at 45%), `--ls-tooltip-enter-rotate-peak` (`-3deg`, at 45%), `--ls-tooltip-enter-rotate-settle` (`2deg`, at 70%), `--ls-tooltip-enter-overshoot` (`0.2`, the fraction of the travel the bubble overshoots away from the element at 45%), `--ls-tooltip-exit-duration` (`130ms`, ease-in), `--ls-tooltip-exit-scale` (`0.95`), `--ls-tooltip-fade-in-duration` (`120ms`, the reduced-motion enter, ease-out) and `--ls-tooltip-fade-out-duration` (`100ms`, the reduced-motion exit, ease-in). These nine animation values were measured in the owner's app (design values only); the former `--ls-tooltip-duration` is removed. Twenty-six variables in total. There is no tooltip shadow (owner) and the mono font stays on the key caps only |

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
| WithShortcut | `end`: none (no wrapper). Corner: wrapper `with-shortcut`. The hint it adds is a normal `ShortcutHint` or `ShortcutBadge` (root `data-slot` `hint` or `badge`) with the extra class `ls-with-shortcut__hint` | the added hint carries `data-hide-below` like any hint and `data-placement` (`end`, `top-start`, `top-end`, `bottom-start`, `bottom-end`); the corner wrapper carries `data-placement` too (the same value, so the app can style the wrapper per corner) | `ls-with-shortcut__hint`; corner wrapper `ls-with-shortcut` |
| ShortcutBar | `bar` | `data-position` (`bottom`, `bottom-start`, `bottom-end`, `static`), `data-layout` (`inline`, `stacked`), `data-tone` (`subtle`, `normal`), `data-size`, `data-hide-below` | `ls-bar`, `ls-bar--<position>`, `ls-bar--stacked`, `ls-bar--sm`; children `ls-bar__label` (`bar-label`), `ls-bar__list` (`bar-list`), `ls-bar__item` (`bar-item`), `ls-bar__entry-label` (`bar-entry-label`) |
| ShortcutModeToggle | `mode-toggle` | `data-active-mode` (the current mode of the group), `data-size` | `ls-toggle`, `ls-toggle--sm`; options `ls-toggle__option` (`mode-toggle-option`) with `data-option` (the mode this button selects) and `data-active` |
| ShortcutModeCycle | `mode-cycle` (the `<button>` itself) | `data-active-mode` (the current mode), `data-size`; children: icon `data-slot="mode-cycle-icon"` (wrapper of the icon, `aria-hidden`), visually hidden name `data-slot="mode-cycle-label"` | `ls-cycle`, `ls-cycle--sm`; `ls-cycle__icon`, `ls-cycle__label`; built-in SVG class `ls-mode-icon` with `data-icon` (`bar`, `inline`, `disabled`); shared helper class `ls-visually-hidden` |
| ShortcutModeSelect | `mode-select` (the `<select>` itself) | `data-active-mode` (the current mode); options carry `value` = the mode id | `ls-select` |
| ShortcutTooltip | `tooltip` (the wrapper span); content `tooltip-content` (`role="tooltip"`, has the `hidden` attribute while closed); label `tooltip-label` | wrapper: `data-placement` (`top`, `bottom`), `data-state` (`open`, `closed`), `data-size`; content: `data-placement` too (so CSS can place it by the content alone) | `ls-tooltip`, `ls-tooltip--sm`; `ls-tooltip__content`, `ls-tooltip__label`, `ls-tooltip__hint` (extra class on the inner `ShortcutHint`, whose own root is still `data-slot="hint"`) |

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
- For `placement="end"` (default) returns a fragment: `<>{child}{showHint && <Hint/>}</>`, where `showHint = visible !== false && mode === "inline"`. The
  child is always the first fragment child, at a fixed position, so React keeps its identity: it does not remount when
  the hint appears or goes away, and focus and state survive a mode change.
- With `placement="end"`, in `bar` and `disabled` mode (and with `visible={false}`) the output is exactly the child: no wrapper, no hint, no added
  attribute, no listener. This is the literal "disabled leaves no trace" of the requirements. **Corner placements are the documented exception** (see below): they leave one inert wrapper span.
- The hint is a `ShortcutHint` (appearance `hint`) or `ShortcutBadge` (appearance `badge`) placed directly after the child
  in flow, with the extra class `ls-with-shortcut__hint` (`margin-inline-start: var(--ls-hint-offset); vertical-align: middle`).
  For `end` it is not absolutely positioned and has no `pointer-events` trick. A block-level child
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

**Corner placements (`top-start`, `top-end`, `bottom-start`, `bottom-end`), owner request of 2026-12-07.** Everything above
describes `placement="end"` (the default). A corner overlay needs a positioned box that is the element's own box, so it cannot
be a loose sibling. Options evaluated (decision Q8, section 11):

| Option | How | Trade-off |
|---|---|---|
| A (✅ decided) | `placement` is a corner: render `<span data-slot="with-shortcut" class="ls-with-shortcut" data-placement>{child}{hint}</span>`, wrapper **always present** while a corner placement is used, in every mode | Child stays at a fixed position inside a stable wrapper, so it never remounts and focus and state survive mode changes. Cost: a corner placement leaves one inert, empty-of-meaning `span` in `bar` and `disabled` mode (and when `visible={false}`), with no hint, no ARIA and no id. Documented as the one exception to "disabled leaves no trace". The wrapper is a layout box (`display: inline-block; position: relative`, zero specificity, so `wrapperClassName` or a stylesheet can change it) |
| B | Wrapper only while the hint is shown | Rejected: the wrapper appearing and disappearing changes the child's parent, so React remounts the child; focus, input text and state are lost on every mode change. Unsafe |
| C | No wrapper; inject `anchor-name` on the child and `position-anchor` on a sibling hint (CSS anchor positioning) | No trace when hidden, but needs style injection on the child (non-forwarding custom components fail silently), unique anchor names from `useId` (needs sanitizing), and browser support that is too recent to be the only path for a 0.1 library. Kept as a deferred idea (13) |
| D | `display: contents` wrapper | Rejected: generates no box, so it cannot be a positioning context |

- With a corner placement the output is `<span data-slot="with-shortcut" class="ls-with-shortcut {wrapperClassName}" data-placement={placement}>`
  containing the child (cloned for `aria-keyshortcuts` and `aria-describedby` exactly as for `end`, same conditions) and, only when
  `mode === "inline"` and `visible !== false`, the hint. The child is always the wrapper's first child.
- The hint is always a `ShortcutBadge` (single key, `role="img"`, full combination in `aria-label`); `appearance` and `content` are
  ignored for corners (no warning; the corner look is defined as the badge). It carries `data-placement`, the id for
  `aria-describedby`, and the class `ls-with-shortcut__hint`. It is `position: absolute` at the chosen corner with logical insets
  (`inset-block-start` / `inset-block-end`, `inset-inline-start` / `inset-inline-end` set to `var(--ls-hint-corner-offset)`),
  `pointer-events: none` (never blocks clicks on the element), and `hideBelow` still hides it with `display: none` (the wrapper
  stays).
- Changing `placement` between `end` and a corner while mounted changes the tree shape, so the child remounts once. `placement`
  is expected to be static per call site; documented. Moving between two corners does not remount.
- The wrapper takes no rest props and no ref (only `wrapperClassName`), so the "forward props" ask stays out of it. If a design
  needs the wrapper as a different element or with attributes, that is a later addition (13).
- Clipping: an ancestor with `overflow: hidden` clips an overhanging badge (no collision handling, no portal). Documented limit.
- `appearance` for `end` is unchanged (`hint` or `badge`).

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
- Markup: `<div data-slot="bar" role="group" data-position data-layout data-tone data-size data-hide-below class="ls-bar ...">`, optional
  `<span data-slot="bar-label">` (the `label` prop, no built-in default, Q6), then `<ul data-slot="bar-list">` with one `<li data-slot="bar-item">`
  per entry: `<span data-slot="bar-entry-label">{label}</span>` (text from `registry.getLabel(entry)`: the entry `label` or `resolveLabel`, so i18n works through props, Q6) and a `ShortcutHint` (`content="keys"`) built from
  `entry.keys` (a string, like the public prop; `useKeyParts` memoizes the parse). The separator between entries is CSS (`li + li::before { content: var(--ls-bar-separator) }`), so it is not
  in the DOM or the accessibility tree. The token value includes the CSS string quotes (3.3).
- Accessible name: the bar is `role="group"`; if the caller passes `aria-label` or `aria-labelledby` it is applied. If
  the caller passes `label` (text) and no `aria-labelledby`, the label span gets an id (`useId`) and the group
  `aria-labelledby`. No `aria-live` (it changes on every scope change and would be noisy).
- Keys: `entry.id` is the list key.
- `position` (default `"bottom"`), all placement in `bar.css` as plain CSS keyed by `data-position`, every selector inside `:where()`
  (specificity 0):
  - `bottom`: `position: fixed`, centered (`inset-inline-start: 50%` with a translate, or `inset-inline: 0; margin-inline: auto; inline-size: fit-content`), `inset-block-end: var(--ls-bar-offset)`, `z-index: var(--ls-bar-z)`.
  - `bottom-start`: `position: fixed`, `inset-block-end: var(--ls-bar-offset)`, `inset-inline-start: var(--ls-bar-offset)` (left in LTR, right in RTL).
  - `bottom-end`: same with `inset-inline-end` (right in LTR).
  - `static`: **no positioning rule at all** (no `position`, no inset, no z-index): normal flow, for embedding and for the comparison
    and demo pages.
  - Because of the zero specificity, users override or drop the placement with their own `className` (a Tailwind utility, a
    plain rule) or with the `--ls-bar-offset` / `--ls-bar-z` variables, with no `!important`. Choosing `static` and placing the bar
    with their own CSS is the supported way to any other position (top, a sidebar, a custom container).
  A fixed bar is not portaled: an ancestor with `transform` or `filter` changes where it anchors (documented limitation).
- `layout` (Q9, default `"inline"`) is emitted as `data-layout` and `ls-bar--stacked`. `inline`: label and keys side by side in each
  item. `stacked`: each `bar-item` is a column (`flex-direction: column; align-items: center; gap: var(--ls-bar-stack-gap)`), key cap on top and
  `bar-entry-label` below (the DOM order stays label then keys; the visual order uses `order`, which is fine because items are not
  focusable). The `·` separator between entries stays and is centered on the item. All CSS, no extra DOM nodes.
- `tone` (owner decision, 2026-12-08; default `"subtle"`) is emitted as `data-tone`. `subtle` keeps the dimmed look of the owner's app (heading
  `--ls-bar-label-fg`, stacked key caps `--ls-bar-key-fg` and `--ls-bar-key-sep-color`, stacked entry labels at `--ls-bar-label-opacity`); it
  is a documented brand exception to 4.5:1 (section 7). `normal` is one zero-specificity rule, `:where(.ls-bar[data-tone="normal"])`, that
  reassigns those variables on the bar itself (`--ls-bar-label-fg`, `--ls-bar-key-fg` and `--ls-bar-key-sep-color` to `var(--ls-color-muted)`,
  `--ls-bar-label-opacity` to `1`), so the heading, the stacked key caps and the stacked labels use the full muted color with no alpha
  dimming. No new token and no hard-coded value; a class on the bar can still override any single variable. A value set on a parent
  or `:root` does not reach the bar under `normal`, because the bar reassigns it locally.
- Several providers: each bar reads its own registry through `useShortcutRegistry()`.

### 4.6a Shared hook `useModeControl` (private)

`src/react/mode/use-mode-control.ts`, its option and result types in `src/react/mode/types/` (one file each). Not exported from the barrel.

- Input: `{ value?: HintMode, onChange?: (mode: HintMode) => void, modes?: readonly HintMode[] }`. `useHintMode()` is called **unconditionally** (fixed hook order, the controlled case just ignores its mode).
- `modes` resolved once per call: default `HINT_MODES`; unknown ids dropped with `isHintMode`; duplicates dropped, first one kept. Empty result: the components render `null`.
- Current mode: `value` when given (even if it is not in `modes`), otherwise the store mode.
- Output: `{ mode: HintMode, modes: readonly HintMode[], select(next: HintMode): void, next(): void }`.
  - `select(m)`: uncontrolled calls the store `setMode(m)`; controlled does not touch the store. In both cases `onChange(m)` is called when provided (same rule as the toggle, 4.6).
  - `next()`: `modes[(index of mode + 1) % modes.length]`; if `mode` is not in `modes`, the first of `modes`; then `select(...)`. With a single mode it selects that same mode (no error).
- No effects, timers or listeners: nothing to clean on unmount. Closest analog: `useHintMode` result shape (`use-hint-mode-result.ts:4`).
- Why one hook: the controlled rule, the `modes` filter and the "next" order exist in exactly one place, so the three controls cannot drift.
- In 0.1 the hook is private. The public way to build another control is `useHintMode` plus `HINT_MODES` (README, stage 7).

### 4.6 `ShortcutModeToggle`

- Built on `useModeControl` (4.6a).
- Closest analog: `useHintMode` result shape (`use-hint-mode-result.ts:4`).
- Renders `<div data-slot="mode-toggle" role="group" data-active-mode={current} class="ls-toggle">` with one
  `<button type="button" data-slot="mode-toggle-option" data-option={m} data-active aria-pressed={active}>` per offered
  mode. Group accessible name comes from the caller's `aria-label` / `aria-labelledby` (no default text).
- **Target look (owner, 2026-12-07): the segmented control.** A neutral bordered container (`--ls-toggle-bg`, `--ls-color-border`, `--ls-radius`)
  holding the options side by side; the active option is filled with the accent (`--ls-toggle-active-bg` / `--ls-toggle-active-fg`, the latter **white**, owner 2026-12-07),
  the others are transparent with `--ls-color-muted` text. The markup above (a group of buttons) already fits it; only `toggle.css` carries the look.
  The compact cycle button is now `ShortcutModeCycle` (4.6b). **Owner look rules of 2026-12-07 (real toggle), added to the target look:** tray background is the muted background (`--ls-toggle-bg`),
  `gap: var(--ls-toggle-gap)` (4px), `border: var(--ls-toggle-border-width) solid var(--ls-color-border)` (1px), `padding: var(--ls-toggle-padding)` (4px), **square options**
  (`border-radius: var(--ls-toggle-option-radius)`, 0), `letter-spacing: var(--ls-toggle-letter-spacing)` (0.05em), and the **selected option has a 6px square mark before its label**
  (`::before`, `inline-size` and `block-size` from `--ls-toggle-mark-size`, `background: currentColor`, in `toggle.css`, so it adds no DOM node). The mark stays on the selected option (it is not replaced by the fill).
- Uncontrolled (no `value`): clicking calls `select(m)` of `useModeControl` (store `setMode(m)`). Controlled: `value` wins and
  `onChange(m)` is called; the store is not touched. In both cases `onChange` is also called when provided.
- `modes` filters and orders the options; an empty array renders nothing. Unknown ids are dropped (`isHintMode`).
- Keyboard: every button is a tab stop (native buttons, no roving tabindex in 0.1); Enter and Space work natively. Visible
  focus ring from `--ls-color-focus`.
- The toggle is **not** hidden in `disabled` mode: it is the control that gets the hints back. It is placed by the app, like
  the standalone hint and badge, so it renders in all three modes (Q7 option (a), decided). It
  is not hidden below any breakpoint.
- Labels are the caller's `ReactNode`s through the `labels` prop (Q6: no built-in text). Fallback is the mode id string, which is an identifier, not prose.
- Hydration: `aria-pressed` starts from the default mode, then follows the stored mode after mount.

### 4.6b `ShortcutModeCycle`

- Built on `useModeControl` (4.6a). Renders one `<button type="button" data-slot="mode-cycle" data-active-mode={mode} data-size class="ls-cycle ...">`; `type` is fixed to `"button"` (omitted from the props). Rest props go on the button; `className` appended; `ref` is the button (`forwardRef`).
- Each click calls `next()`: order is the `modes` order, default `bar -> inline -> disabled -> bar`. Controlled: `value` wins, `onChange(next)` is the only effect; uncontrolled also writes the store (4.6a).
- Content: `<span data-slot="mode-cycle-icon" class="ls-cycle__icon" aria-hidden="true">{icon}</span>` where `icon = icons?.[mode] ?? <ModeIcon mode={mode} />`, then
  `<span data-slot="mode-cycle-label" class="ls-cycle__label ls-visually-hidden" aria-live="polite" aria-atomic="true">{labels?.[mode] ?? mode}</span>`. The button shows the **current** mode's icon.
- Accessible name: the visually hidden label text, which comes from `labels[mode]` (app text, Q6) and falls back to the mode id. A caller `aria-label` or `aria-labelledby` wins (it is in the rest props and set on the button). The name changes with the mode, and the label span is the `aria-live` region so the new name is announced after a click while focus stays on the button. Support for live regions inside a button varies between screen readers, so this is settled in the stage 6 / 7 NVDA and VoiceOver pass, not assumed. The button has no `aria-pressed` (it is an action, not a two-state toggle).
- `icons` replaces the icon of the listed modes only (a `ReactNode`, usually an SVG); the wrapper is always `aria-hidden`, so a custom icon is never read.
- Empty `modes`: renders `null`. A single mode: the button renders and a click re-selects that mode.
- Renders in all three modes including `disabled` (Q7 option (a), owner 2026-12-07); never hidden below a breakpoint; reads no registry data beyond the hint mode.
- Hydration: the first render shows the default mode's icon and name, then the stored mode after mount (same as the toggle).

### 4.6c Default mode icons (drawn by us)

- Three inline SVGs, hand-drawn on a 24 by 24 grid (so the owner-confirmed `--ls-icon-stroke` of 2px renders as light as in the reference app, about 1.33px at 16px; a first 16-grid draft looked too heavy, owner 2026-12-12) with simple strokes: `bar` = a keyboard (rounded rectangle with a row of four key dots, a row of three and a space bar line), `inline` = an eye inside four rounded scan corners (almond outline plus a pupil dot), `disabled` = the keyboard with one diagonal stroke from the top start corner to the bottom end corner. The composition follows the owner's app (owner 2026-12-12: keyboard, scan-eye and struck-through keyboard); only the composition is shared, the coordinates are written for this library. **Not copied or traced from lucide or any icon set**; the shapes are plain geometry written for this library.
- Shape data is a constant (path strings, one entry per mode, plus the shared `viewBox`) in `src/react/mode/icons/constants/icon-shapes.ts`; its type in `src/react/mode/icons/types/icon-shape.ts`. `src/react/mode/icons/mode-icon.tsx` is the only logic file: `ModeIcon({ mode })` returns `<svg class="ls-mode-icon" data-icon={mode} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true" focusable="false">` with the paths. Stroke width, size and rounding come from CSS (`--ls-icon-stroke`, `--ls-icon-size-*`, `stroke-linecap: round`), so they follow the theme and the `size` prop; color is `currentColor`.
- Private (not exported). Apps override through `icons`.

### 4.6d `ShortcutModeSelect`

- Built on `useModeControl` (4.6a). Renders a native controlled `<select data-slot="mode-select" data-active-mode={mode} class="ls-select" value={mode}>` with one `<option value={m}>` per mode in `modes`, text `labels[m] ?? m` (the mode id is an identifier, not prose, Q6). Rest props of a select go on the element (`className` appended, `ref` is the select).
- `onChange` of the native element is handled internally: the event value is checked with `isHintMode` and then `select(value)` runs; the public `onChange` receives the `HintMode`, not the event. Controlled: `value` wins; uncontrolled writes the store.
- Group name: the caller's `aria-label`, `aria-labelledby` or an associated `<label>`; no default text. Keyboard and screen reader behavior are native. The `<option>` text is plain (the `labels` type is `string`, 3.1).
- If `value` is a mode that is not in `modes`, the browser shows the first option while `data-active-mode` still reports `value`; documented, not corrected.
- Renders in all modes including `disabled` (Q7 option (a)). Empty `modes`: renders `null`.
- Hydration: starts with the default mode selected, then the stored mode after mount.
- A custom popover menu (a styled dropdown instead of the native select) is deferred to 0.2; the `createPopup` of the UI SDK is a reference only (not a dependency).

### 4.7 Shared helper

`src/react/shared/join-class-names.ts`: `joinClassNames(...parts: (string | false | null | undefined)[]): string`.
Pure, no dependency (no `clsx`). Only used for the `ls-*` plus user `className` join. The visually hidden rule (`ls-visually-hidden`, in `toggle.css`) is plain CSS, not a helper.

### 4.8 Styling rules (`src/styles/*.css`)

- Hand-written, one file per component (`hint.css`, `badge.css`, `with-shortcut.css`, `tooltip.css`, `bar.css`, `toggle.css`) plus
  `base.css` (nothing but `:where(.ls-*) { box-sizing: border-box }`). `with-shortcut.css` also holds the corner rules:
  `:where(.ls-with-shortcut) { position: relative; display: inline-block }`, four selectors `:where(.ls-with-shortcut__hint[data-placement="top-start"])` and the other three corners, each with `position: absolute`, logical insets from `--ls-hint-corner-offset`, `pointer-events: none`.
  `bar.css` holds the `data-position` and `data-layout` rules (4.5). `buildStyles()` takes an explicit ordered list
  (`STYLE_FILES` in `scripts/constants/style-files.ts`: `base`, `hint`, `badge`, `with-shortcut`, `tooltip`, `bar`, `toggle`) and
  concatenates exactly those into `dist/styles.css`. It never reads the directory (alphabetical order would put `badge`
  before `hint`) and it does not skip missing files: each stage appends its file to the list in the same commit that adds the
  file (stage 3: `base`, `hint`; stage 4: `badge`, `with-shortcut`; stage 4b: `tooltip`; stage 5: `bar`; stage 6a: `toggle`; stage 6b extends that file, no new entry). A listed file that does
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
  `@media (prefers-reduced-motion: no-preference)` is the only place a transition with movement may be defined. The one exception is the `ShortcutTooltip` fade (owner, 2026-12-07): its opacity transition is defined for every user, and only its movement lives in the `no-preference` block (see `tooltip.css` below). Nothing else in 0.1 animates.
- Focus ring for the toggle options, the cycle button and the select: `:focus-visible { outline: 2px solid var(--ls-color-focus); outline-offset: 2px }`.
- `tooltip.css` (stage 4b), every selector in `:where()`:
  - `.ls-tooltip`: `position: relative; display: inline-block` (zero specificity, so `className` or a stylesheet can change it, for example to `display: block` or `inline-flex`).
  - `.ls-tooltip__content`: `position: absolute; inline-size: max-content; max-inline-size: min(var(--ls-tooltip-max-inline-size), 90vw)`, `z-index: var(--ls-tooltip-z)`, `background: var(--ls-tooltip-bg)`, `color: var(--ls-tooltip-fg)`, `border-radius: var(--ls-tooltip-radius)`, padding from the two padding variables, `font-size: var(--ls-tooltip-font-size)` with `text-wrap: pretty`, inline-flex layout done on an **inner** element, never by setting `display` on the content itself: the content uses the native `hidden` attribute while closed, and any author `display` rule would override the UA `[hidden]` rule. A guard `:where(.ls-tooltip__content[hidden]) { display: none }` is added so a user stylesheet that does set `display` cannot make a closed tooltip visible by accident. Placement: `[data-placement="top"]` puts it above (`inset-block-end: 100%`), `[data-placement="bottom"]` below (`inset-block-start: 100%`), both centered on the element **by layout, not by a transform**: `inset-inline: calc(-1 * min(var(--ls-tooltip-max-inline-size), 90vw))` (the same negative bound on both sides, so the box is centered on the element in LTR and RTL) with `margin-inline: auto` and the fixed `inline-size: max-content`. The bound is the full max width, so the space between the two insets is always wider than the bubble and the auto margins can center it. The insets do not widen the box (its width is fixed), so they cause no horizontal scrollbar. The browser snaps a layout-centered box to device pixels, so the 1px key-cap borders stay crisp; the earlier `left: 50%` plus `translate: -50% 0` put the box on fractional pixels and the transform raster blurred them. No `translate` in the file has a horizontal part. The arrow is centered the same way (`inset-inline: 0; margin-inline: auto` with its fixed size) and its `translate` is only vertical.
  - Hover bridge: `.ls-tooltip__content::before` is a transparent box on the side facing the element, `block-size: var(--ls-tooltip-offset)` (the offset is `10px`, the arrow tip sits inside it, so the bridge covers the whole gap), full content width, so the pointer can travel from the element to the tooltip without leaving the wrapper (WCAG 1.4.13 "hoverable"). The offset is the bridge, not a margin on the content. The arrow does not break it: the arrow is `::after` and the bridge is `::before`, two separate pseudo-elements, neither uses `pointer-events: none`.
  - Arrow (owner, 2026-12-07, measured): `.ls-tooltip__content::after` is a square of `--ls-tooltip-arrow-size` (10px) with `border-radius: var(--ls-tooltip-arrow-radius)` (2px), `background: var(--ls-tooltip-bg)`, `rotate: 45deg`, centered by layout (`inset-inline: 0; margin-inline: auto`). Its **center** is `--ls-tooltip-arrow-inset` (2px) inside the bubble edge facing the element: `[data-placement="top"]` uses `inset-block-end: 0` and `translate: 0 calc(50% - var(--ls-tooltip-arrow-inset))`, `[data-placement="bottom"]` uses `inset-block-start: 0` and `translate: 0 calc(-50% + var(--ls-tooltip-arrow-inset))`. The visible tip stays about 5px from the element (offset 10px). No extra DOM node. In `forced-colors` the arrow uses `Canvas` with a `ButtonBorder` border like the bubble.
  - Inner layout (label then hint) uses `gap: var(--ls-tooltip-gap)`; the inner `ShortcutHint` gets local variable overrides on `.ls-tooltip__content`: `--ls-key-bg: transparent`, `--ls-key-fg: var(--ls-tooltip-fg)`, `--ls-key-border: var(--ls-tooltip-key-border)`, `--ls-key-sep-color: var(--ls-tooltip-fg)`, so the caps read on the coral background in both schemes; the app can still override them.
  - Animation (owner, 2026-12-07, measured in the owner's app; values are the `--ls-tooltip-*` variables of 3.3). The closed state stays the native `hidden` attribute. **Enter**: a keyframe animation that starts when `hidden` is removed (no `@starting-style`). Inside `@media (prefers-reduced-motion: no-preference)`: `ls-tooltip-enter`, `--ls-tooltip-enter-duration` with `--ls-tooltip-enter-easing`; 0%: opacity 0, translate 6px (`--ls-tooltip-travel`) toward the element, scale `enter-scale-from`, rotate 0; 45%: opacity 1, translate `enter-overshoot` times the travel away from the element, scale `enter-scale-peak`, rotate `enter-rotate-peak`; 70%: scale 1, rotate `enter-rotate-settle`; 100%: opacity 1, translate 0, scale 1, rotate 0. The bubble is centered by layout, so no keyframe or exit `translate` has a horizontal part (the logical centering now combines with the animation); the direction toward the element comes from an internal sign (`--_tooltip-dir`, 1 for `top`, -1 for `bottom`) set per placement. `transform-origin` points at the element: `50%` horizontally, and at the element side beyond the bubble edge by the offset (`top`: `calc(100% + offset)`, `bottom`: `calc(-1 * offset)`). **Exit**: the `[hidden]` rule sets `display: none` (guard), `opacity: 0` and, in `no-preference`, `translate` toward the element by the travel and `scale: var(--ls-tooltip-exit-scale)`; it carries `transition: opacity, translate, scale` over `--ls-tooltip-exit-duration` `ease-in` plus `display ... allow-discrete`, so the bubble stays rendered while it fades out. **`reduce`**: outside the media block the enter is a plain fade (`ls-tooltip-fade-in`, `--ls-tooltip-fade-in-duration`, `ease-out`) and the exit a plain fade (`--ls-tooltip-fade-out-duration`, `ease-in`); every movement, scale, rotate and `transform-origin` rule lives only inside `no-preference`. In a browser without `allow-discrete` the tooltip disappears at once (graceful).
  - `forced-colors`: system colors (`CanvasText` text on `Canvas` with a `ButtonBorder` border) so the tooltip stays readable. `prefers-contrast: more`: border on.
- `toggle.css` holds all three mode controls (created in stage 6a with the toggle rules, extended in stage 6b with the cycle, select, icon and visually hidden rules), every selector in `:where()`:
  - `.ls-toggle`: tray with `background: var(--ls-toggle-bg)`, `gap: var(--ls-toggle-gap)`, `padding: var(--ls-toggle-padding)`, `border: var(--ls-toggle-border-width) solid var(--ls-color-border)`, `border-radius: var(--ls-toggle-radius)` (`0`, square tray as in variant A; **pending owner confirmation** through a Chrome comparison, the earlier text said `--ls-radius`).
  - `.ls-toggle__option`: `border-radius: var(--ls-toggle-option-radius)` (square), `letter-spacing: var(--ls-toggle-letter-spacing)`, muted text, transparent background. `[data-active]` fills with `--ls-toggle-active-bg` / `--ls-toggle-active-fg` and shows `::before { content: ""; inline-size: var(--ls-toggle-mark-size); block-size: var(--ls-toggle-mark-size); background: currentColor; margin-inline-end: ... }` (the 6px mark).
  - `.ls-cycle`: `[data-active-mode="disabled"]` sets `color` and `border-color` to `var(--ls-cycle-disabled-fg)` (owner 2026-12-07; the struck-through icon and the label keep color from being the only signal); other modes keep the normal colors. Base: a square button with the same tray look (`--ls-toggle-bg`, border, padding, `letter-spacing` unused), icon sized by `--ls-icon-size-md` (`--ls-icon-size-sm` for `.ls-cycle--sm`), no mark.
  - `.ls-mode-icon`: `inline-size` and `block-size` from `--ls-icon-size-*`, `stroke-width: var(--ls-icon-stroke)`, `stroke-linecap: round`, `stroke-linejoin: round`.
  - `.ls-select`: `font-family: var(--ls-font-mono)`, `background: var(--ls-toggle-bg)`, `color: var(--ls-color-text)`, same border and padding variables, `border-radius: var(--ls-toggle-option-radius)`, `letter-spacing: var(--ls-toggle-letter-spacing)`; the native arrow is left alone.
  - `.ls-visually-hidden`: the standard clip pattern (`position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap`), never `display: none`, so the name stays in the accessibility tree.
  - `forced-colors`: borders and the active option use system colors; the mark keeps `currentColor` so it stays visible.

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

### 4.10 `ShortcutTooltip` (stage 4b)

Closest analogs: the corner wrapper of `WithShortcut` (4.4: an always-present positioned wrapper that never remounts the child, `useId` wiring through `cloneElement`) and the standalone `ShortcutHint` (4.2) for the keys. No analog in the code for open/close state: it is a small `useState` component, the only stateful visual component besides the mode controls. Files: `src/react/tooltip/shortcut-tooltip.tsx`, `use-tooltip-state.ts` (private hook: open state, timers, Escape listener), `types/`, `constants/` (4.10 "Files" below).

**It does not know about the hint mode.** It never calls `useHintMode`, reads no registry and registers nothing. In `bar`, `inline` and `disabled` it behaves the same. It calls `usePlatform` only through the inner `ShortcutHint`.

**Structure** (always the same tree, closed or open, server or client):

```html
<span data-slot="tooltip" class="ls-tooltip [className]" data-placement="top" data-state="closed" data-size="md">
  <!-- the child, first, cloned with aria-describedby and (when keys is given) aria-keyshortcuts -->
  <span data-slot="tooltip-content" class="ls-tooltip__content" role="tooltip" id="{useId}" data-placement="top" hidden>
    <span data-slot="tooltip-label" class="ls-tooltip__label">Save</span>
    <!-- only when keys is given: a standalone ShortcutHint (content="keys", hideBelow="never", class ls-tooltip__hint) -->
  </span>
</span>
```

- **Rendered always, hidden with the native `hidden` attribute while closed** (decision T2). Reasons: (1) `aria-describedby` always points at an element that exists, so there is no dangling reference and no id that appears only after hover; a hidden element is still valid for `aria-describedby`, so a screen reader user hears the description on focus even though the bubble is not painted; (2) the server markup and the first client render are identical (state starts closed), so there is no hydration difference and no `useId` timing issue; (3) `hidden` works even if `styles.css` is not loaded (a headless user does not get a permanently visible tooltip). Cost: one extra span and one `ShortcutHint` (when `keys` is given) per tooltip instance in the DOM while closed; acceptable for toolbars, and documented. The alternative (render only when open) was rejected because it breaks the description for assistive tech.
- The child is always the wrapper's first child at a fixed position, so it never remounts and focus and state survive open and close. The wrapper is the one exception to "no trace" and is not tied to any mode (the tooltip has no `disabled` behavior at all).
- `id` comes from `useId()`, called unconditionally at the top. It goes on the content, and the child is cloned with `aria-describedby` set to that id: appended after a space to an existing value, never overwritten, not duplicated. When `keys` is given and the child has no `aria-keyshortcuts` of its own, the clone also gets `aria-keyshortcuts={getAriaKeyShortcuts(keys, { platform })}` (computed as in "Hooks order" below, not through `useKeyParts`, which needs a string). `key` and `ref` of the child are kept (`cloneElement`). If `children` is not a single valid element (text, Fragment), nothing is injected; the tooltip still opens on hover and focus through the wrapper and shows its text, but it is not tied to the element (documented, tested).
- Non-forwarding custom child: `aria-describedby` and `aria-keyshortcuts` are dropped silently; the tooltip still shows on hover and focus (events come from the wrapper by bubbling, not from the child). Documented with the same "forward props to your root" note as `WithShortcut`.
- **Hooks order**: the sub-part that formats keys is the inner `ShortcutHint` (only mounted when `keys` is given). For `aria-keyshortcuts` the component needs the platform formatting too, so `ShortcutTooltip` always calls `usePlatform()` unconditionally and, when `keys` is a non-empty string, calls `getAriaKeyShortcuts(keys, { platform })` inside a `useMemo` keyed on `keys` and `platform`. No conditional hook.

**Open and close (state in `use-tooltip-state.ts`, three booleans: `hovered`, `focused`, `dismissed`; `open = (hovered || focused) && !dismissed`):**

| Event (handlers on the wrapper, so they also cover the tooltip content) | Effect |
|---|---|
| `onPointerEnter`, `event.pointerType !== "touch"` | `dismissed = false`; after `delay` ms (default 0; `0` sets it at once) `hovered = true`. The timer is stored in a ref |
| `onPointerLeave` | Clear the timer; `hovered = false` at once. Because the content is a descendant of the wrapper, moving the pointer from the element onto the tooltip does not fire a leave, so the tooltip is **hoverable** and **persistent** while the pointer is over it (WCAG 1.4.13); the CSS bridge (4.8) covers the gap between them |
| `onFocus` (React's focus event bubbles, so a focused child or a focusable descendant counts) | If the target matches `:focus-visible`: `dismissed = false`, `focused = true` at once (no delay). The check is `try { target.matches(":focus-visible") } catch { true }`, and treats an engine without support as "yes", so a mouse click on a button does not leave the tooltip stuck open after the pointer leaves, while keyboard focus always opens it |
| `onBlur` | If `relatedTarget` is outside the wrapper (or null): `focused = false`. Moving focus between two focusable nodes inside the wrapper keeps it open |
| `Escape` `keydown` | A `keydown` listener on `document` is added **only while `open`** (effect with cleanup) and removed on close and on unmount. On `Escape`: `dismissed = true`. It calls neither `preventDefault` nor `stopPropagation`, so another Escape handler (a dialog, an app shortcut) still runs; pressing Escape with a tooltip open may therefore also trigger that other handler (documented). The tooltip reopens on the next pointer enter or focus |
| Unmount | The effect cleanup clears the hover timer and removes the `document` listener. No listener or timer outlives the component |

- `data-state` is `open` or `closed` on the wrapper; the content has `hidden` exactly while closed. Only one tooltip at a time is a property of use (it opens on hover or focus of one element), not enforced by a global store: moving from one element to the next closes the first by `pointerleave` or `blur`, and with two focus/hover sources at once two tooltips can be open (documented, not prevented in 0.1).
- **Touch**: pointer events with `pointerType === "touch"` are ignored, so a tap does not open (and does not stick). The tooltip shows through keyboard focus only (for example a Bluetooth keyboard on a tablet). `hideBelow` does not apply: there is no such prop. Pen and mouse behave as hover.
- **Mode independence, stated for the owner**: the tooltip is the one place the library shows a shortcut regardless of the hint mode. An app that wants hints off in `disabled` does not render it; an app that already has a full tooltip puts a standalone `ShortcutHint` (which also ignores the mode, 4.2) inside its own tooltip content.
- **Positioning limits, documented in the component comment and the README**: placement is two CSS values (`top`, `bottom`), centered on the element. There is **no collision handling and no flip**: near a viewport edge the tooltip can overflow it or be clipped by an ancestor with `overflow: hidden` or `contain`, and a `transform` ancestor changes nothing here (no fixed positioning). There is **no portal**, so a tooltip inside a clipped container is clipped with it. Long labels wrap at `max-inline-size` (`--ls-tooltip-max-inline-size`, 20rem). A full engine (measuring, flip, portal) is deferred to 0.2 or later (13).
- Errors and warnings: an invalid `keys` throws in render (same contract as `ShortcutHint`). A negative or non-finite `delay` is treated as `0`. No console warning.
- Server render: the closed tree above. Nothing reads `window` or `document` during render; the `document` listener and timers exist only after mount and only while open (8).
- `size` goes to `data-size`, `ls-tooltip--sm` and the inner `ShortcutHint` `size`. There are no `variant` or `content` options: the inner hint is always `content="keys"`, `variant="solid"` (the local variable overrides in 4.8 make it read on the coral background).

Files (each type or constant in its own file, kebab-case; logic files hold only functions): `src/react/tooltip/shortcut-tooltip.tsx`, `use-tooltip-state.ts`, `types/shortcut-tooltip-props.ts`, `types/shortcut-tooltip-placement.ts`, `types/use-tooltip-state-result.ts`, `constants/tooltip-defaults.ts` (placement `"top"`, size `"md"`, `delay` 0). `src/styles/tooltip.css`. Barrel: `ShortcutTooltip`, `ShortcutTooltipProps`, `ShortcutTooltipPlacement`.

## 5. Changes to existing code

| File | Change | Why / paths checked |
|---|---|---|
| `src/react/index.ts` | Add 8 component exports and 17 type exports (3.1; `useModeControl`, `ModeIcon`, the icon shapes and `useTooltipState` stay private) | Only barrel touched; stage 4b adds `ShortcutTooltip`, `ShortcutTooltipProps` and `ShortcutTooltipPlacement`, stage 6a the toggle, 6b the cycle, the select and `ShortcutModeIcons`. The tooltip reads `usePlatform` and the key formatters only; it reads no registry, no hint-mode store and no storage, so none of those paths can break. `tests/dist/shared-core.test.ts` and CI import `dist/react/index.*`; the new exports are additive |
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
src/styles/base.css, hint.css, badge.css, with-shortcut.css, tooltip.css, bar.css, toggle.css
src/react/shared/join-class-names.ts
src/react/tooltip/                  (stage 4b)
  shortcut-tooltip.tsx, use-tooltip-state.ts
  types/ shortcut-tooltip-props.ts shortcut-tooltip-placement.ts use-tooltip-state-result.ts
  constants/ tooltip-defaults.ts
src/react/hint/
  shortcut-hint.tsx, shortcut-badge.tsx, with-shortcut.tsx, use-key-parts.ts
  types/ hint-content.ts hint-size.ts hint-variant.ts hint-hide-below.ts
         shortcut-hint-props.ts shortcut-badge-props.ts with-shortcut-props.ts with-shortcut-placement.ts key-parts.ts
  constants/ hint-defaults.ts
src/react/bar/
  shortcut-bar.tsx, shortcut-bar-content.tsx, select-bar-entries.ts
  types/ shortcut-bar-props.ts shortcut-bar-position.ts shortcut-bar-layout.ts select-bar-options.ts
  constants/ bar-defaults.ts
src/react/mode/                     (stages 6a and 6b; the three mode controls moved here from bar/)
  use-mode-control.ts               (6a, private shared hook, 4.6a)
  shortcut-mode-toggle.tsx (6a), shortcut-mode-cycle.tsx, shortcut-mode-select.tsx (6b)
  types/ 6a: shortcut-mode-toggle-props.ts use-mode-control-options.ts use-mode-control-result.ts
         6b: shortcut-mode-cycle-props.ts shortcut-mode-select-props.ts shortcut-mode-icons.ts
  constants/ default-control-modes.ts, default-toggle-size.ts, default-cycle-size.ts  (split in 6b)
  icons/                            (6b)
    mode-icon.tsx                   (function component, only logic file here)
    types/ icon-shape.ts
    constants/ icon-shapes.ts       (path data for bar, inline, disabled)
tests/helpers/oklch.ts              (stage 2, oklch to sRGB and contrast ratio)
```

## 6. UI and styling

- `ShortcutTooltip` is outside the three hint modes: label (and keys) show on hover and focus in `bar`, `inline` and `disabled` alike. Empty states: no `keys` means label only (no hint node); empty `label` is the app's mistake (an empty bubble would show; no warning in 0.1). The wrapper span and the hidden content stay in the DOM in every mode (4.10), so "disabled leaves nothing" does not apply to it by design (owner decision).
- Three hint modes: `bar` (the bar shows, `WithShortcut` is just the child), `inline` (`WithShortcut` adds a hint after the
  child, the bar renders `null`), `disabled` (neither renders anything; the toggle still shows; standalone hints and badges still
  render because the app placed them: Q7 option (a), decided; the cycle button and the select follow the same rule as the toggle).
- Empty states: bar with no matching entries renders `null`; hint with `content="label-and-keys"` and no label renders keys only;
  toggle, cycle and select with no `modes` render nothing.
- `disabled` mode leaves in the DOM: from `WithShortcut` with `placement="end"`, nothing but the user's own element, untouched (no wrapper, no
  attribute); with a corner placement, one inert `<span data-slot="with-shortcut">` around the element (Q8, option A; no hint, no ARIA, no id); from the bar, nothing. The toggle, and standalone hints and badges, remain (Q7 option (a), decided), and so do the cycle button and the select.
- Look: **variant A (industrial) is the chosen style (owner, 2026-12-07)**; values come from `design/style-comparison/variants/a-industrial.css`. Mode-control look rules from the owner's real toggle (muted tray, 4px gap, 1px border, 4px padding, square options, 6px square mark before the selected label, 0.05em letter-spacing) are in 4.6 and 4.8, and feed `tokens.json` in stage 2 and `toggle.css` in stage 6. Reference for the default (from requirements): warm cream light surface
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
- Corner badge: it is the same badge (`role="img"`, `aria-label` with the full combination), absolutely positioned, `pointer-events: none`,
  and described by id from the child exactly as for `end`. It overlaps the element's corner, so it must not cover the element's own
  text or focus ring: the offset is a variable and the manual check looks at it at 200% zoom. The wrapper is not focusable and has no role.
  Because the badge is a visual overlay on a focusable element, its contrast pair is the same as the badge key cap (already listed).
- Tooltip (4.10): WCAG 1.4.13 content on hover or focus: **dismissible** (Escape closes it without moving focus or pointer), **hoverable** (the pointer can move onto the tooltip and it stays, thanks to the wrapper and the CSS bridge), **persistent** (stays open while hovered or focused until the pointer or focus leaves, or Escape). `role="tooltip"` on the content, `aria-describedby` on the child pointing at its `useId` id (content hidden or not, the description is available to assistive tech), `aria-keyshortcuts` on the child when `keys` is given (and the keys are also in the description text, a mild duplicate like the one noted for `WithShortcut`; the manual check in stage 4b settles whether to keep both). The tooltip never takes focus, is not a dialog and has no interactive content. Keyboard-only use: focus the element by Tab and the tooltip shows at once (no delay), Escape dismisses. Keyboard focus only (`:focus-visible`) opens it, so a mouse click does not leave it stuck. Contrast: the pair `--ls-tooltip-fg` on `--ls-tooltip-bg` (white on coral) is the same documented brand exception as the active toggle text (about 3.11:1 light, 2.88:1 dark; the tooltip text is small, so it is not "large text" under WCAG and sits below 4.5:1 by owner choice), asserted at the known values by the stage 4b contrast test and overridable through `--ls-tooltip-fg` and `--ls-tooltip-bg`. The key caps inside it use white text on the coral background (same pair) with a translucent white border (non-text, asserted at 3:1 or documented as decorative, as the key border). `forced-colors` switches to system colors.
- Bar `layout="stacked"` changes visual order only (key above label) while the DOM keeps label then keys; items are not focusable, so there is no
  focus-order mismatch.
- Badge (Q5): `role="img"` with `aria-label` holding the full combination ("Ctrl + K") and the same `title`; the visible square shows only the main key. A caller `aria-label` wins.
- Bar: `role="group"` with a name when the app provides one; list semantics inside; not focusable, not live.
- Toggle: native buttons with `aria-pressed`, visible `:focus-visible` ring, keyboard-only use through Tab, Enter, Space.
- Cycle button: a native `<button>`, keyboard through Tab, Enter, Space. Its accessible name is the app-provided label of the current mode (hidden text, falls back to the mode id), a caller `aria-label` wins. The name change is announced through an `aria-live="polite"` region inside the button; real support is checked in the NVDA and VoiceOver pass (stage 7). The icon wrapper is `aria-hidden` and the SVG has `focusable="false"`, so neither the built-in nor an overriding icon is read. No `aria-pressed`. Icon contrast: `currentColor` on `--ls-toggle-bg` is covered by the same pair as the toggle text, and the icon is a non-text graphic (3:1).
- Select: native `<select>`; the name must come from the app (`aria-label`, `aria-labelledby` or `<label>`), the library adds none. Keyboard (arrows, typeahead, Space, Enter) and the screen reader list are native, and the native control follows `color-scheme`.
- Contrast pairs added for the stage 2 test: `--ls-toggle-active-fg` on `--ls-toggle-active-bg` (already listed; brand exception, white), muted text on `--ls-toggle-bg` (toggle options, text 4.5:1), `--ls-color-text` on `--ls-toggle-bg` (select text, 4.5:1), `--ls-color-border` on `--ls-color-surface` for the tray border (non-text, 3:1 or documented as decorative).
- Contrast pairs (the list the test in stage 2 covers, each in **both schemes** (light values and the dark values from `$extensions`, which the three dark selectors print), read from `tokens.json`):

  | Pair | Kind | Min |
  |---|---|---|
  | `--ls-key-fg` on `--ls-key-bg` | text | 4.5:1 |
  | `--ls-key-fg` on `--ls-color-surface` (outline variant: transparent background, so it sits on the surface) | text | 4.5:1 |
  | `--ls-bar-fg` on `--ls-bar-bg` | text | 4.5:1 |
  | `--ls-color-muted` on `--ls-bar-bg` (bar label and entry labels) | text | 4.5:1 |
  | `--ls-toggle-active-fg` on `--ls-toggle-active-bg` | text | **brand exception**: white on coral, asserted at the known values (about 3.11:1 light, 2.88:1 dark), not 4.5:1 |
  | `--ls-color-focus` on `--ls-color-surface` | non-text | 3:1 |
  | `--ls-cycle-disabled-fg` on `--ls-toggle-bg` (cycle icon and border, graphic) | non-text | 3:1, both schemes; if it fails, report the ratio to the owner instead of changing the owner's value |
  | `--ls-key-border` on `--ls-color-surface` and `--ls-bar-border` on `--ls-color-surface` | non-text | 3:1 (or documented as decorative if the owner's pick has a border below it, since the key text carries the meaning) |

  The risky pair is `--ls-toggle-active-fg` on the coral accent (about `oklch(0.68 0.18 35)`): white on it is about 3.11:1 in light and 2.88:1 in dark.
  The active foreground is **white (owner decision, 2026-12-07, as in the owner's app and variant A)**, a **documented brand exception** to the 4.5:1 text rule; it stays overridable through `--ls-toggle-active-fg`, the README states the ratios, and the stage 2 contrast test asserts the known values (about 3.11:1 light, 2.88:1 dark, with a small tolerance) for this pair instead of 4.5:1. All other text pairs keep 4.5:1, with one more brand exception: the bar's **subtle tone** (default, owner decision 2026-12-08). Its dimmed heading, stacked key caps and stacked entry labels are about 2.22:1 / 1.91:1 / 1.56:1 in light and 3.28:1 / 2.63:1 / 1.88:1 in dark (on the composited bar), below 4.5:1 by owner choice; `tone="normal"` uses the full `--ls-color-muted` and meets 4.5:1 (about 4.60:1 light, 7.19:1 dark), which the existing "muted text on bar" pair already asserts. The README (stage 7) states the ratios and the opt-out. The bar background is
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
| `WithShortcut` | `end`: only the child (default mode `bar`). Corner: the wrapper span and the child, no badge (the wrapper is stable, so hydration matches) | Hint appears after the child if the stored mode is `inline`. This shifts the neighbours of the child (layout shift), inherent to the hydration-safe design: the README (stage 7) documents it and the option of an app-level default mode so the first render already matches the user's usual mode |
| `ShortcutBar` | `null` (default mode `bar`, but `useShortcuts` is empty on the server, so also empty selection: `null`) | Appears after effects register shortcuts; stored mode applied by `hydrate()` |
| `ShortcutModeToggle` | Options with the default mode active | Follows stored mode |
| `ShortcutModeCycle` | Button with the default mode's icon and label | Icon and name follow the stored mode |
| `ShortcutModeSelect` | Select with the default mode selected | Follows stored mode |
| `ShortcutTooltip` | The closed tree: wrapper (`data-state="closed"`), the child with `aria-describedby` (and `aria-keyshortcuts` `Control+K`, for `keys`) and the hidden content with its `useId` id, label and (with `keys`) the `Ctrl+K` hint. The `useId` id is stable between server and hydration | Nothing changes at mount: no effect runs until the first open. Opening sets state and, while open, adds one `document` keydown listener. On Mac the hint becomes `⌘K` and `aria-keyshortcuts` becomes `Meta+K` after mount (same `usePlatform` path as the hint). Never reads storage or the hint mode |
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
| Hint in a clipped parent | `end`: in flow, clipped only if the parent clips its own content. Corner: an ancestor with `overflow: hidden` clips an overhanging badge (documented; set `--ls-hint-corner-offset` to 0 or clear the overflow) | 4.4 |
| Corner placement in `bar` / `disabled` / `visible={false}` | One inert wrapper span stays (no hint, no ARIA, no id); the child keeps its node | 4.4 (Q8 A) |
| `placement` flips between `end` and a corner while mounted | Tree shape changes, child remounts once (documented: keep `placement` static); corner to corner does not remount | 4.4 |
| Corner placement with `appearance="hint"` or `content` | Ignored: corners always render the badge | 4.4 |
| Corner badge over a clickable element | `pointer-events: none`, clicks reach the element | 4.4, 4.8 |
| Corner wrapper inside a flex or grid row, or a block child | The wrapper is `inline-block`; the app changes it with `wrapperClassName` (zero-specificity rule) | 4.4, 4.8 |
| RTL with corners | `start` and `end` are logical, so `bottom-end` is bottom-left | 4.8 |
| Bar `bottom-start` / `bottom-end` in RTL | Logical insets flip | 4.5 |
| Bar `position="static"` | No positioning rule applied at all | 4.5 |
| User wants another bar position | Use `static` plus own CSS, or override with their className or `--ls-bar-*` | 4.5 |
| Bar `layout="stacked"` with entries without space | Items wrap per the list's flex-wrap; stacked items are columns | 4.5 |
| RTL | Logical margins flip (`margin-inline-start`) | 4.8 |
| Toggle controlled and uncontrolled together | `value` wins; the store is not touched | 4.6 |
| Toggle, cycle or select with `modes=[]` | Renders nothing | 4.6, 4.6a |
| Cycle: current mode (controlled `value`) not in `modes` | Next is the first of `modes` | 4.6a |
| Cycle with one mode | Renders; click re-selects the same mode | 4.6a, 4.6b |
| Cycle: `icons` gives a node for one mode only | The others keep the drawn defaults; wrapper stays `aria-hidden` | 4.6b |
| Cycle: `labels` missing a mode | Name falls back to the mode id | 4.6b |
| Cycle clicked fast several times | Each click reads the current mode and moves one step; controlled use gets one `onChange` per click | 4.6a |
| Select: `value` not in `modes` | Browser shows the first option; `data-active-mode` shows `value` | 4.6d |
| Select: native event value is not a mode | Ignored (`isHintMode`), no `onChange` call | 4.6d |
| Any of the three controls in `disabled` mode | Still rendered | 4.6, 4.6b, 4.6d (Q7) |
| `ShortcutTooltip` in `bar`, `inline` or `disabled` mode | Same behavior in all three: label and keys on hover and focus. It never reads the mode | 4.10 (T1) |
| Tooltip with no `keys` (or `keys=""`) | Label only; no hint node, no `aria-keyshortcuts`; `aria-describedby` still set | 4.10 |
| Tooltip `keys` invalid | `ShortcutParseError` in render, like `ShortcutHint` | 4.10 |
| Tooltip: pointer moves from the element onto the tooltip | Stays open (descendant of the wrapper plus the CSS bridge over the gap) | 4.8, 4.10 |
| Tooltip: Escape while open | Closes and stays closed until the next pointer enter or focus; no `preventDefault`, other Escape handlers still run | 4.10 |
| Tooltip: element focused by mouse click | `:focus-visible` is false, so focus does not open it; hover still does | 4.10 |
| Tooltip: touch tap | Ignored (`pointerType "touch"`); only keyboard focus opens it | 4.10 |
| Tooltip: unmount while open or while the hover timer runs | Cleanup clears the timer and removes the `document` listener | 4.10 |
| Tooltip near a viewport edge or inside `overflow: hidden` | Can overflow or be clipped; no collision handling, no portal (documented limit; apps with a full tooltip use a standalone `ShortcutHint` inside it) | 4.10, 13 |
| Tooltip child is text, a Fragment or a non-forwarding component | Opens and shows by the wrapper events; `aria-describedby` and `aria-keyshortcuts` are not added (not tied to the element) | 4.10 |
| Tooltip around `WithShortcut`, or `WithShortcut` around a tooltip | Not supported: neither is a DOM element that forwards the injected props, so the wiring of the outer one is lost. Use one of the two on an element | 4.4, 4.10 |
| Child already has `aria-describedby` | The tooltip id is appended after a space; no duplicate | 4.10 |
| Two tooltips on nested hover and focus sources | Both may be open (no global "one at a time" store in 0.1) | 4.10 |
| RTL | `inset-inline` with the same negative bound and `margin-inline: auto`: centered either way; `top` and `bottom` do not flip | 4.8 |
| Several providers | The tooltip reads no registry, so providers do not matter | 4.10 |
| Several providers | Each component reads its own registry through `useShortcutRegistry()` | 4.5 |
| Unmount while mode changes | No effects or timers in the hint, badge, `WithShortcut`, bar or mode controls, nothing to clean (the tooltip is the exception: its cleanup is in 4.10) | 4.2 to 4.6 |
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
| 4 | `tests/react/hint/shortcut-badge.test.tsx` (main key only, long key name, same hooks; `aria-label` and `title` hold the full combination, `Ctrl + K` with the platform stub and `⌘ + K` on Mac, a caller `aria-label` wins, `role="img"`; renders in `disabled`); `tests/react/hint/with-shortcut.test.tsx`: output is exactly the child in `bar` and `disabled` (innerHTML equal to a render of the bare child, no wrapper), hint as the following sibling only in `inline`, `visible={false}`, **corner placements** (`top-start`, `top-end`, `bottom-start`, `bottom-end`: wrapper `span[data-slot="with-shortcut"]` with `data-placement`, child is its first child, hint is a badge with `data-placement` and `ls-with-shortcut__hint`; the wrapper stays and the hint is absent in `bar`, `disabled` and `visible={false}`; the child keeps the same DOM node, input value and focus across all three modes; `aria-keyshortcuts` and `aria-describedby` behave as for `end`; `appearance` and `content` ignored; `wrapperClassName` applied; `end` still renders no wrapper in every mode; SSR/hydration of the wrapper with no mismatch), CSS check that the corner rules and the bar position rules are all `:where`-wrapped (in the `tests/styles/styles-css.test.ts` of stage 3 extended with the new files), child not remounted on mode change (same DOM node, input value and focus kept), `aria-keyshortcuts` injection and non-overwrite, `aria-describedby` injection (points at the hint's id, which exists in the DOM; merge with an existing value appends and keeps the old ids; no duplicate id; caller-provided `ariaKeyShortcuts={false}` skips it; absent in `bar`, `disabled` and `visible={false}` with no id left in the DOM), stable `useId` id between `renderToString` and hydration (same id on server and client, no mismatch warning), non-element child, non-forwarding custom child (hint present and not `aria-hidden`), badge appearance, hook order stable when props flip; SSR/hydration with a stored `inline` mode |
| 4b | Folder `tests/react/tooltip/`. `shortcut-tooltip.test.tsx` (DOM; timers through the test runner's fake timers or a short real `delay`): structure (wrapper `data-slot="tooltip"`, child first, content `role="tooltip"` with `hidden` while closed); opens on `pointerenter` after `delay` and at once with `delay={0}`; closes on `pointerleave`; opens on keyboard focus at once and closes on blur; focus moving between two nodes inside the wrapper keeps it open; Escape closes (listener present only while open, removed after close and on unmount: spy on `document.addEventListener` and `removeEventListener`); no `preventDefault` on Escape; reopens on the next enter; hoverable: leave events from the child onto the content do not close; a `touch` pointer event is ignored; mouse-click focus (`:focus-visible` false) does not open; `aria-describedby` equals the content id and the id exists in the DOM; merge appends to an existing value without duplicates; `aria-keyshortcuts` only with `keys`, not overwritten, `Control+K` and `Meta+K` with the platform stub; label only without `keys` (no hint node, no `aria-keyshortcuts`); with `keys` the content has a `ShortcutHint` with `Ctrl+K` / `⌘K`; `placement` `top` and `bottom` set `data-placement` on wrapper and content; `size` reaches the wrapper and the inner hint; `className` on the wrapper; invalid `keys` throws; non-element child and a non-forwarding child still open and show; the child keeps its DOM node, input value and focus across open and close; **mode independence**: the same assertions run in `bar`, `inline` and `disabled` (store set before render), and the component never calls `useHintMode` (checked by rendering it with no provider at all and by the same output in the three modes); timer cleanup on unmount (no state update warning). `shortcut-tooltip-ssr.test.tsx` (`renderToString`, no DOM): closed tree with `hidden`, `Ctrl+K`, `Control+K`, stable `useId` id server and hydration, hydration without mismatch warning. `tests/styles/styles-css.test.ts` extended (in process): `tooltip.css` rules are all `:where`-wrapped, every `var(--ls-*)` used exists in `buildTheme()` (including the twenty-five `--ls-tooltip-*`), the `[hidden]` guard rule is present, `.ls-tooltip__content` has no `display` declaration outside that guard, the hover bridge rule exists and its `block-size` is `var(--ls-tooltip-offset)`, not the offset plus the arrow (the arrow does not break the hoverable bridge: `::before` bridge and `::after` arrow are separate rules, the bridge is not `pointer-events: none`, and the arrow adds no DOM node), the arrow rules exist for `top` and `bottom` with the rotate, the center inset (`translate` with `--ls-tooltip-arrow-inset`), the radius and the same background variable as the bubble, placement rules for `top` and `bottom`, **reduced motion**: the `ls-tooltip-enter` keyframes (0%, 45%, 70%, 100%, each translate keeping `-50%` horizontally), the exit rules (translate, scale, exit transition), the `transform-origin` rules and every `--ls-tooltip-enter-*`, `--ls-tooltip-exit-*` and `--ls-tooltip-travel` use exist only inside `@media (prefers-reduced-motion: no-preference)`; outside it only the `ls-tooltip-fade-in` keyframes (opacity) and the fade-out transition remain (so with `reduce` there is no translate, scale or rotate); no `@starting-style` exists; the helper `tests/helpers/css-rules.ts` reads `@keyframes` steps apart (`readKeyframes`) so `from`, `to` and percentages are never treated as selectors, `text-wrap: pretty` is present; `STYLE_FILES` order now has `tooltip` after `with-shortcut`. `tests/styles/contrast.test.ts` extended: `--ls-tooltip-fg` on `--ls-tooltip-bg` asserted at the known ratios (about 3.11:1 light, 2.88:1 dark, small tolerance, same values as the active toggle pair), both schemes. `tests/tokens/build-theme.test.ts` extended: the `--ls-tooltip-*` lines exist with the stated values (padding `0.75rem` / `0.375rem`, font size `0.75rem`, offset `10px`, arrow size `10px`, arrow inset `2px`, arrow radius `2px`, travel `0.375rem`, the enter and exit motion values, z `150`; every length and time carries a unit and `--ls-tooltip-duration` is gone), `--ls-tooltip-bg` equals `--ls-color-accent` in both schemes, `--ls-tooltip-z` is greater than `--ls-bar-z`. The delay test also asserts the default: `pointerenter` opens at once with no `delay` prop. Existing tests unchanged |
| 5 | `tests/react/bar/select-bar-entries.test.ts` (no DOM); `shortcut-bar.test.tsx`: `data-position` for `bottom`, `bottom-start`, `bottom-end`, `static`; `data-layout` and `ls-bar--stacked` for `layout`; `bar.css` check (in process): the position and layout rules are `:where`-wrapped, `static` has no positioning declaration, only `--ls-*` variables used; renders only in `bar` mode, labeled entries, `scopes`, updates when a scope is pushed or a shortcut unregisters (live registry), empty state `null`, no subscription in `inline`, `aria-labelledby`, two providers; SSR test |
| 6a, 6b | Folder `tests/react/mode/`. **6a** runs `use-mode-control.test.tsx`, `shortcut-mode-toggle.test.tsx`, the toggle SSR case and the `toggle.css` checks; **6b** runs the cycle, select, icons and SSR tests, the three-control sync test and the cycle, select and icon CSS checks (including `--ls-cycle-disabled-fg` on `[data-active-mode="disabled"]`). Full list: `use-mode-control.test.tsx` (the private hook through a probe, like `tests/helpers/platform-probe.tsx`): uncontrolled `select` writes the store and persists through the storage adapter, controlled does not touch the store, `onChange` called in both, `modes` default order, unknown and duplicate ids dropped, `next()` wraps `bar -> inline -> disabled -> bar`, `next()` from a mode not in `modes`, one-mode case. `shortcut-mode-toggle.test.tsx`: `modes`, `labels` fallback, `aria-pressed`, `data-active-mode` and `data-option`, keyboard activation (Enter, Space), stays rendered in `disabled`. `shortcut-mode-cycle.test.tsx`: default order and wrap through repeated clicks, controlled and uncontrolled, custom `modes` order, current icon shown (`data-icon` of the built-in SVG), `icons` override for one mode (others keep defaults), icon wrapper and SVG `aria-hidden`, accessible name from `labels` for the current mode and mode-id fallback, name changes after click, the label span has `aria-live="polite"`, caller `aria-label` wins, `data-slot="mode-cycle"`, `data-active-mode`, `data-size`, rest props and ref on the button, renders in `disabled`, `modes=[]` renders nothing. `shortcut-mode-select.test.tsx`: one `<option>` per mode in `modes` order, text from `labels` with mode-id fallback, `data-slot="mode-select"` and `data-active-mode`, change event calls `onChange(mode)` and writes the store when uncontrolled, controlled `value`, rest props and ref on the select, renders in `disabled`, `modes=[]` renders nothing. `tests/styles/styles-css.test.ts` extended in process: `toggle.css` rules are `:where`-wrapped, every `var(--ls-*)` used (including `--ls-toggle-*` and `--ls-icon-*`) exists in `buildTheme()`, `.ls-visually-hidden` does not use `display: none`, the tray, square-option and mark declarations are present. Icons test: `ModeIcon` renders an SVG with `aria-hidden="true"` and `focusable="false"` for each of the three modes. SSR test (`renderToString`, hydration without mismatch) for the three controls |
| 7 (after 6b) | `tests/dist/` checks: `exports` resolves both CSS files and the react entry exports the 8 components (and not `useModeControl` or `useTooltipState`); end-to-end test with `ShortcutProvider`, `useShortcut`, `WithShortcut`, `ShortcutBar` and the three mode controls together (a change in one is reflected in the others) in the three modes; bundle size record |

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
- ✅ 0.1 API kept small: no `platform` prop, no bar `max` / `filter` / `includeUnlabeled`, no `position="top"`
  (every prop is public from 0.1.0; adding later is not breaking, removing is). The `placement` prop was added back on 2026-12-07.
- ✅ Bar placement is plain CSS keyed by `data-position` inside `:where()`; `static` applies none; users override with their own
  className or the `--ls-bar-*` variables (4.5). No JS positioning.
- ✅ The segmented control (neutral bordered container, active option filled with the accent) is the target look of `ShortcutModeToggle` (4.6), with the look rules of the owner's real toggle (muted tray, 4px gap, 1px border, 4px padding, square options, 6px square mark on the selected option, 0.05em letter-spacing; owner, 2026-12-07).
- ✅ **Variant A is the chosen style** (owner, 2026-12-07).
- ✅ **Active toggle text is white** (owner, 2026-12-07; as in the owner's app and variant A). Documented brand exception to 4.5:1 (about 3.11:1 light, 2.88:1 dark), overridable by `--ls-toggle-active-fg`, asserted at the known value by the contrast test. Light `--ls-color-muted` is `oklch(0.54 0.013 58.071)`, `--ls-icon-stroke` is `2px`; corner offset `-4px`, stack gap `2px`, icons `14px`/`16px`, toggle padding `4px`, border `1px` confirmed.
- ✅ **Three mode controls on one private hook** (`useModeControl`, own file): `ShortcutModeToggle`, `ShortcutModeCycle`, `ShortcutModeSelect`. One place for the controlled rule, `modes` and the cycle order. Not exported in 0.1; custom controls use `useHintMode` (owner, 2026-12-07).
- ✅ Default cycle icons are drawn by us (no icon set, no dependency), SVG by CSS size and stroke variables, `aria-hidden`, overridable by `icons`. Eye (not scan) for `inline`: it reads as "hints visible" and is easy to draw; the owner sees it in the stage 6 manual check and can ask for a change before 0.1.0.
- ✅ `ShortcutModeSelect` is a native `<select>` with plain-text `labels` (an `<option>` cannot hold elements) and no `size` prop (native `size` omitted); the popover menu waits for 0.2 (`createPopup` of the UI SDK is a reference only, not a dependency).
- ✅ Cycle accessible name is hidden text plus an `aria-live="polite"` region inside the button, because `labels` are `ReactNode` and `aria-label` needs a string. Announcement support is verified in the screen reader pass.
- ✅ The three controls and the mode folder: all three live in `src/react/mode/` (moved from `bar/`, where only the toggle was planned).
- ✅ Contrast test and oklch helper in stage 2; packaging fallback (attw exclusion) and a tarball check planned up front.
- ✅ No new dependency, no UI SDK; React 18 and 19 both supported (no 19-only APIs: no `use`, no ref-as-prop, no `<Context>` as provider).

✅ Decided by the owner on 2026-12-07 (Q1 to Q7; the whole plan still needs the owner's yes before stage 1):

- ✅ **Q1, small-screen default.** `hideBelow` defaults to `"touch"` (coarse pointer, no hover) for `WithShortcut` and the bar, and to
  `"never"` for the standalone `ShortcutHint` and `ShortcutBadge`. `sm` / `md` / `lg` and `never` stay as props. Detecting the first
  physical keydown to reveal hints is deferred to 0.2 (section 13). Known limitation, for the README: a tablet with a Bluetooth keyboard
  and no mouse may report a coarse pointer and stay hidden; `hideBelow="never"` fixes it.
- ✅ **Q2, inline hint position.** *Partly reversed on 2026-12-07 (owner, after seeing the real app).* The default stays the in-flow `end`
  placement. The `placement` prop is back with four corner values (`top-start`, `top-end`, `bottom-start`, `bottom-end`) that overlay a badge on
  a corner (4.4). The earlier "no position prop in 0.1" is no longer true.
- ✅ **Q3, `WithShortcut` structure.** Fragment, child first, hint a conditional following sibling, no wrapper; literally nothing
  in the DOM in `bar` and `disabled`. *Still true for `placement="end"`; corner placements use a wrapper (Q8).*
- ✅ **Q8, wrapper strategy for corner placements. Decided by the owner on 2026-12-07: option A.**
  A corner overlay needs a positioned box. Options (full table in 4.4):
  - **(A) Wrapper always present while a corner placement is used, in every mode. Chosen.** The child never remounts (focus, input text and state
    survive mode changes), SSR and hydration match, no JS. Cost: in `bar` and `disabled` one inert `span` stays around the element, so
    "disabled leaves no trace" holds only for `placement="end"`; documented as the one exception.
  - (B) Wrapper only while the hint is shown. Rejected as unsafe: remounts the child and loses focus on every mode change.
  - (C) No wrapper, CSS anchor positioning with an injected `anchor-name`. Keeps "no trace" but needs style injection on the child (fails
    for non-forwarding components) and very recent browser support. Deferred idea.
  - A wrapper added later must stay inert (no hint, no ARIA, no id, zero-specificity styles). Sub-choices inside (A), as written: corners always render the badge; the wrapper is `inline-block` and
    `position: relative` at zero specificity; the only wrapper prop is `wrapperClassName`; `placement` is expected static.
- ✅ **Q9, bar stacked layout (key above label). Decided by the owner on 2026-12-07: a typed prop.** `layout?: "inline" | "stacked"`
  (default `"inline"`) only sets `data-layout` and `ls-bar--stacked`; all the look is CSS. Reason: discoverable and typed, one line of code,
  and the `data-layout` hook is stable API. CSS-only was rejected.
- ✅ **Q4, dark mode (changed from the proposal).** Explicit, light by default. Supported signals: `.dark` on an ancestor (Tailwind and
  shadcn convention, works for nested dark sections), `[data-ls-color-scheme="dark"]`, and `[data-ls-color-scheme="auto"]`, which follows
  `prefers-color-scheme` only when the app asks. No signal means light. README precedence: explicit attribute (`light` or `dark`) beats
  `.dark`, which beats `auto` (3.3).
- ✅ **Q5, `ShortcutBadge`.** The single-key square, and it carries an `aria-label` (and `title`) with the full combination, for example
  "Ctrl + K" (4.3, 7).
- ✅ **Q6, no built-in text.** Bar `label` prop, toggle `labels` prop, entry labels through `registry.getLabel` and `resolveLabel`, so i18n
  works through props. Documented in the README task (stage 7).
- ✅ **Q7, `disabled` mode.** Option (a): standalone hint, badge and toggle always render, including in `disabled`. Only `WithShortcut` and
  the bar obey the mode. The toggle `modes` prop stays. **Extended 2026-12-07: the cycle button and the select always render too** (all three mode controls).

Tooltip decisions (fourth round, 2026-12-07):

- ✅ **T1, the tooltip is its own component, independent of the hint mode (owner).** `ShortcutTooltip` never reads the mode and shows label and keys in `bar`, `inline` and `disabled`. Reason (owner): it is a separate thing, one tooltip at a time, not noisy. It is not folded into `WithShortcut` (which obeys the mode and describes through a hint) and it is not an option of `ShortcutHint`.
- ✅ **T2, always rendered and hidden with the `hidden` attribute, not mounted on open.** Safest for SSR and accessibility: identical server and client trees, `aria-describedby` never dangles, the description reaches screen readers on focus, and a missing `styles.css` cannot leave a tooltip visible. Cost: one extra span (plus a hint when `keys` is given) per instance, documented.
- ✅ **T3, pure CSS positioning (`top`, `bottom`), no collision handling, no portal, no dependency (owner).** The limit is documented. Apps that already have a full tooltip (the owner's app) put a standalone `ShortcutHint` inside their own tooltip content; the hint also ignores the mode, so that works in every mode. A full engine (measuring, flip, portal) is deferred (13).
- ✅ **T4, interaction rules.** Opens on pointer hover (after `delay`, default 0 ms, instant, as the owner's app) and on keyboard `:focus-visible` (at once); closes on leave, blur and Escape; Escape neither prevents default nor stops propagation; touch pointers are ignored (focus only); `hideBelow` does not exist on it. Hoverable and persistent by DOM structure (descendant content) plus a CSS bridge. "Render without keys" is simply omitting `keys` (no extra prop).
- ✅ **T5, tooltip look values, decided from the owner's app (2026-12-07).** The owner asked to read the real values instead of guessing; they were read from the app's tooltip (design values only, nothing copied). Background = the brand coral (same literal as `--ls-color-accent`); text white (the same documented brand exception as the toggle, about 3.11:1 light and 2.88:1 dark); radius 4px; padding 6px vertical and 12px horizontal (`0.375rem 0.75rem`); font size 12px (`0.75rem`) with `text-wrap: pretty` (long titles fill the lines up to the max width); an **arrow**: a 10px square rotated 45 degrees with a 2px radius, same coral, centered on the side that points to the element; z-index 150 (a variable, above the bar's 50 and everything the library renders); hover delay 0 (instant; default `delay` is 0, not 300); side offset 10px (the arrow height, measured later in Chrome; the arrow center sits 2px inside the bubble edge); no shadow; animation measured in Chrome on 2026-12-08: enter 340ms `cubic-bezier(0.2, 0.9, 0.3, 1)` with a 6px movement, scale 0.92 to 1.03 to 1 and a small rotation (-3deg, 2deg, 0), exit 130ms ease-in (6px, scale 0.95, fade); with `prefers-reduced-motion: reduce` only a fade (120ms in, 100ms out), no movement. Replaces the earlier proposal (padding `0.25rem 0.5rem`, offset `0.5rem`, z 60, no arrow, delay 300). Still proposals, because the owner gave no number: the label-to-hint gap (`0.5rem`), the key-cap border (white at about 60% alpha, transparent key background), `max-inline-size` 20rem; the animation values are now measured, no longer proposals; each is one variable, a one-line edit in `tokens.json` after the stage 4b manual check. Variables: twenty-five in total after the motion round (3.3).

## 12. Coordination with the plan

- Phase 3 of `agent-os/plan.md` ("Components + `tokens.json` to `theme.css`"), scope of 0.1.0 option 1: `ShortcutHint`,
  `ShortcutBadge`, `WithShortcut`, contextual bar, toggle, industrial `theme.css`. Decisions C4 (one theme, `industrial`,
  minimal variables) and the "Styling: layers" section apply.
- Semver: additive, `0.x`, no breaking change. Public surface added: 8 components, 18 types (including `WithShortcutPlacement`, `ShortcutBarLayout`, `ShortcutModeIcons`, `ShortcutTooltipPlacement`), 2 CSS subpaths, the `--ls-*`
  variables, `data-slot` values and `ls-*` classes (3.3, 3.4).
- Packaging: two new `exports` entries (`./theme.css`, `./styles.css`, plain string values, no `types` condition); `files` unchanged
  (`dist`); `sideEffects: ["**/*.css"]` already covers CSS; one new devDependency (`style-dictionary`); `peerDependencies`
  unchanged; no runtime dependency. Proof: `publint` expected clean; `attw --pack . --profile node16` may flag the CSS subpaths, so the
  fallback `--exclude-entrypoints ./theme.css ./styles.css` is planned in stage 2; `tests/dist` checks that both CSS files are in the
  `npm pack` output. Bundle: components enter only the `react` entry (React is external); the `core` entry is unchanged; CSS is a
  separate opt-in file. Record the `dist/react/index.js` size before and after in stage 7 (target: no `core` growth). The three drawn SVGs are a few hundred bytes of path data; no icon dependency is added. `data-slot` values `mode-cycle` and `mode-select` and the `ls-cycle`, `ls-select`, `ls-mode-icon`, `ls-visually-hidden` classes are public from 0.1.0.
- Stage split: stage 6 is delivered as two PRs, 6a (hook and toggle) and 6b (cycle, select, icons); each leaves the library building, and the barrel grows additively in each. Semver and packaging impact are the same as for a single stage. Stage 7 depends on 6b.
- Tooltip stage: `ShortcutTooltip` is its own stage 4b and PR (branch `feature/shortcut-tooltip`, after stage 4) so stage 4 stays small. It belongs to phase 3, scope item "contextual hints" of 0.1.0 option 1, as an addition decided by the owner on 2026-12-07; it needs no new plan decision beyond this spec. Semver: additive (a new export, 3 new type names, 26 new `--ls-tooltip-*` variables, new `data-slot` values `tooltip`, `tooltip-content`, `tooltip-label` and classes `ls-tooltip*`, all public from 0.1.0). Packaging: no `exports`, `peerDependencies` or `files` change; the CSS goes into the existing `styles.css`; the new component adds a few hundred bytes to `dist/react/index.js` and no dependency. Stage 7 depends on 4b and 6b.
- Phase 4 (demo) and phase 5 (publish, versioning in `dev` with a tag) are untouched. The comparison page may later seed the demo
  (kept outside `src/`).
- Privacy: nothing from the plan's privacy list is used. The look is rewritten from design values only (colors, radii, sizes) with
  `ls-*` names; no Lanzate source code, routes, model names, prices, customers or URLs. Demo text on the comparison page is invented
  ("New item", "Search", "Save"). The word "Lanzate" appears only as the brand (docs, `package.json` author), and the pre-release
  `lanzate` search will list the files of this spec.

## 13. Out of scope

Help dialog; SCSS, Tailwind v4 `@theme` and `tokens.ts` outputs; `minimal` and `shadcn` themes (the comparison page only draws
them, as options); collision detection or portals (including for `ShortcutTooltip`: a full tooltip engine with measuring, flip, portal, controlled `open`, rich content, a global "one open at a time" rule and a mode-aware option is deferred to 0.2 or later; the arrow is part of 0.1 (owner, 2026-12-07) but fixed to the CSS placement; apps that own a full tooltip put a standalone `ShortcutHint` inside it); animations and enter/exit transitions (except the `ShortcutTooltip` fade and small movement, owner 2026-12-07); roving tabindex or arrow-key
navigation in the bar and toggle; registering shortcuts from `WithShortcut`; built-in text or fonts; i18n; a bare `prefers-color-scheme` block that darkens the page without an app signal (Q4); the demo site and GIFs (phase 4); registry changes of any kind; Vue or Svelte adapters.

Deferred from 0.1 (candidates for 0.2, each is purely additive): `platform` prop on the components, bar `max`, `filter` and
`includeUnlabeled`, bar `position="top"`, extra `placement` values beyond the four corners (`top`, `start`), anchor-positioned corners with no wrapper (Q8 option C),
a wrapper with rest props or a custom element for corner placements, a custom popover menu for choosing the mode (0.2; `createPopup` of the UI SDK is a reference only, the UI SDK is not a dependency), a public `useModeControl`, a `size` for `ShortcutModeSelect`, and detection of the first physical keydown to reveal hints on touch-first devices (Q1: until then, a tablet with a Bluetooth keyboard and no mouse may report a coarse pointer and stay hidden, and `hideBelow="never"` fixes it).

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

## Changes from owner feedback after stage 1 (2026-12-07)

F-1. `placement` back on `WithShortcut`: `end` default plus four corners; corners use the badge; wrapper strategy evaluated and decided as Q8 option A (3.1, 3.4, 4.4, 4.8, 6, 7, 8, 9, 10, 11, 13).
F-2. Bar `position` gets `bottom-start` and `bottom-end`; placement is `:where()` CSS keyed by `data-position`, `static` applies none, users override (3.1, 4.5, 9, 10).
F-3. Bar `layout` (`inline` or `stacked`) with `data-layout`: decided as a typed prop plus CSS, Q9 (3.1, 3.3, 3.4, 4.5, 7, 11).
F-4. Segmented toggle is the target look; cycle icon button deferred (4.6, 11, 13).
F-5. New variables `--ls-hint-corner-offset` and `--ls-bar-stack-gap` (3.3); one new type file per new type (5).

## Changes from owner decisions, second round (2026-12-07)

S-1. Variant A recorded as the chosen style (owner changes item 7, 6, 11).
S-2. `ShortcutModeCycle` and `ShortcutModeSelect` added next to the toggle, on the private `useModeControl` hook (3.1, 3.4, 4.6a, 4.6b, 4.6d, 5, 11).
S-3. Default cycle icons drawn by us, `aria-hidden`, overridable, with new icon variables (3.3, 4.6c, 4.8, 5).
S-4. Q7 option (a) applies to all three controls (4.6, 4.6b, 4.6d, 6, 9, 11).
S-5. Look rules of the owner's real toggle recorded for stages 2 and 6 (3.3, 4.6, 4.8): muted tray, 4px gap, 1px border, 4px padding, square options (supersedes the 4px option radius), 6px square mark on the selected option, 0.05em letter-spacing.
S-6. Public API counts (7 components, 15 types), data-* table, CSS, accessibility, tests and the stage 6 and 7 tasks updated; popover menu deferred to 0.2 (3.1, 3.4, 4.8, 7, 10, 12, 13).

## Changes from owner decision, stage 6 split (2026-12-07)

T-1. Stage 6 split into 6a (hook and toggle, `feature/shortcut-mode-toggle`) and 6b (cycle, select, icons, `feature/shortcut-mode-cycle-select`, depends on 6a); numbers not renumbered, stage 7 depends on 6b (owner changes item 12, 4.8, 5, 10, 12).
T-2. Disabled cycle look uses the destructive color through the new `--ls-cycle-disabled-fg`, with the exact light and dark values (owner changes item 13, 3.3, 4.8, 7).
T-3. Square toggle options (radius 0) confirmed; key caps and button-like parts keep 4px (owner changes item 13).
T-4. Estimate: 6a 0.5 day, 6b 0.5 day; total stays about 7.5 to 8.5 days.

## Changes from owner decision, third round (2026-12-07)

W-1. Active toggle text is white, replacing every "dark" decision (owner changes items 6 and 14, 3.3, 4.8, 7, 11); brand exception to 4.5:1, test asserts the known ratio.
W-2. Light `--ls-color-muted` is `oklch(0.54 0.013 58.071)` (3.3, 14b).
W-3. `--ls-icon-stroke` is 2px (3.3).
W-4. Confirmed values: corner offset -4px, stack gap 2px, icons 14px and 16px, toggle padding 4px, border 1px (3.3).

## Changes from owner decision, fourth round (2026-12-07)

H-1. New component `ShortcutTooltip`, independent of the hint modes (owner changes item 15, 1, 3.1, 4.10, 11 T1).
H-2. API: `label`, optional `keys`, single-element `children`, `placement` `top` or `bottom`, `delay`, `size`, `className`; counts now 8 components and 17 types (3.1, 5, 12).
H-3. Always rendered and hidden with `hidden`, for SSR and `aria-describedby` safety (4.10, 8, 11 T2).
H-4. Pure CSS placement, no collision, no portal, limit documented, standalone `ShortcutHint` inside an app's own tooltip as the alternative (4.8, 4.10, 11 T3, 13).
H-5. WCAG 1.4.13 rules, Escape listener only while open, touch ignored, `:focus-visible` gate (4.10, 7, 9, 11 T4).
H-6. `--ls-tooltip-*` variables (first nine, then fourteen, now twenty-five after the 2026-12-08 motion round; see H-7); `tooltip.css` added to `STYLE_FILES` (4.8); tests (10); stage 4b and stage 7 dependency (`tasks.md`, 12).
H-7. T5 closed with the values read from the owner's app tooltip (2026-12-07): padding `0.375rem 0.75rem`, font size `0.75rem` with `text-wrap: pretty` (fills the lines up to the max width), arrow (10px square, 45 degrees, 2px radius, same coral), z 150, default `delay` 0, offset 0 (changed to 10px on 2026-12-08), no shadow, enter and exit animation with a reduced-motion rule (fade only). Variables go from nine to fourteen (added arrow size, arrow radius, font size, travel, duration), then to twenty-five on 2026-12-08 (added arrow inset and the enter, exit and fade motion values; `--ls-tooltip-duration` removed); bridge, animation and reduced-motion rules in 4.8; tests in 10; defaults in 3.3, 4.10, 11 (T4, T5), 12, 13.

## What changed during implementation

Stage 2 (code review round 1, 2026-12-07):

- Dimensions in `tokens.json` use `rem` (4px is `0.25rem`, 6px is `0.375rem`, 2px stack gap is `0.125rem`), as variant A does; only `--ls-toggle-border-width` and `--ls-icon-stroke` are `px`. Same rendered size at the default font size; 3.3 lists the px values for readability.
- `scripts/build-tokens.ts` also exports `writeTheme()` (the direct-run writer) next to `buildTheme()`, and Style Dictionary warnings are configured to fail the build (`log.warnings: "error"`).
- The `attw` exclusion was needed and is applied: without it attw reports `NoResolution` for `./theme.css`. Only `./theme.css` is excluded for now; stage 3 adds `./styles.css`. publint passes with no exclusion.

Stage 3 (code review round 1, 2026-12-07):

- `src/styles/base.css` scopes `box-sizing` to `:where(.ls-hint, .ls-hint *)`, not the generic `:where(.ls-*)` of 4.8 (`.ls-*` is not a valid selector). Review decision: make it generic now (for example `:where([class^="ls-"], [class*=" ls-"])`) so stages 4 to 6 do not have to remember to extend it; to be done with the first stage that adds a second component.
- `./styles.css` is added to the `attw` exclusion (`check:package` is green with both `./theme.css` and `./styles.css` excluded).
- `scripts/build-styles.ts` also exports `writeStyles()` (the direct-run writer) next to `buildStyles()`, like `build-tokens.ts`.

Stage 4 (code review round 1, 2026-12-08):

- `src/styles/base.css` is now the generic `:where([class^="ls-"], [class*=" ls-"])`, closing the stage 3 note above. Every library element carries an `ls-*` class, so nothing is lost.
- The `end` margin rule is keyed by `[data-placement="end"]` (`:where(.ls-with-shortcut__hint[data-placement="end"])`), not by the bare `.ls-with-shortcut__hint` of 4.4, so a corner badge does not get the in-flow margin. The `pointer-events: none` is on the four corner rules only; the standalone badge keeps pointer events.
- `ShortcutBadge` sets `aria-label` only when the caller gave neither `aria-label` nor `aria-labelledby` (4.3 said "wins"; this avoids two competing names). The default `title` (the combination) is set only when the caller gave no `title`, no `aria-label` and no `aria-labelledby`, so a caller name is never contradicted by the hover text.
- A private type file `src/react/hint/types/with-shortcut-appearance.ts` holds `"hint" | "badge"` (not in the barrel; the public export count stays as in 3.1).

Stage 4b (code review round 1, 2026-12-08):

- Tooltip centering uses physical `left: 50%` (content and arrow) with `translate: -50% ...`, not `inset-inline-start` as 4.8 said. 4.8 was wrong: in RTL `inset-inline-start: 50%` anchors the right edge at 50% and the physical translate then moves it a further half width left, so the bubble ends up off-center. Physical `left` plus a symmetric physical translate is centered in both directions (accepted). A logical alternative exists (`inset-inline: 0; margin-inline: auto; inline-size: max-content`), but it would lose the `translate` used by the enter animation, so the physical pair stays.
- `ShortcutTooltip` renders the label then the inner `ShortcutHint` spaced with `margin-inline-start: var(--ls-tooltip-gap)` on `.ls-tooltip__hint`, not an inner flex layout with `gap` (4.8). Same visual result, no `display` on the content.
- FIXED (review 1, 2026-12-08): `--ls-tooltip-offset` is emitted as the unitless `0`, so `calc(100% + var(--ls-tooltip-offset))` and the bridge `calc(0 + 10px)` are invalid CSS (a bare number cannot be added to a length in `calc`). The token now carries a unit (`0px`) and 3.3 says so. The stage 7 variable reference (README) must state that `--ls-tooltip-offset` needs a unit (`0px`, not `0`).
- FIXED (found in real Chrome, 2026-12-08): `tooltip.css` wrote the pseudo-elements inside `:where()` (`:where(.ls-tooltip__content::after)`). A pseudo-element is not valid inside `:where()`, so the browser dropped the whole rule and neither the arrow (`::after`) nor the hover bridge (`::before`) rendered. The rules are now `:where(.ls-tooltip__content[data-placement="top"])::before`: selector part inside `:where()`, pseudo-element outside, specificity stays at (0,0,1). `tests/helpers/css-rules.ts` `isWhereWrapped` accepts an optional trailing `::name`, and `tests/styles/styles-css.test.ts` fails if any selector in the built sheet (and `dist/styles.css` when present) has `::` inside `:where(`, or if a pseudo-element rule is not `:where(...)::name`. No other style file had the pattern.

- UPDATED (2026-12-08, owner measurement in Chrome): `--ls-tooltip-offset` is `10px`, the bridge `block-size` equals the offset, the arrow center sits `--ls-tooltip-arrow-inset` inside the edge, the enter is a keyframe animation (no `@starting-style`), `--ls-tooltip-duration` is replaced by the animation variables; 25 `--ls-tooltip-*` variables (3.3, 4.8). Tests to update: `tests/styles/tooltip-css.test.ts` and `tests/tokens/build-theme.test.ts`.
- FIXED (2026-12-08, owner saw it in Chrome, devicePixelRatio 0.9): the 1px key-cap borders in the tooltip looked partly missing. Cause: `left: 50%` plus `translate: -50% 0` put the bubble on fractional pixels (left 631.61, key left 680.2) and the transform raster anti-aliased the 1px borders at 60% alpha. Now the bubble and the arrow are centered by layout (`inset-inline` with a symmetric negative bound, `margin-inline: auto`, fixed `inline-size`) and no `translate` has a horizontal part. New token `--ls-tooltip-max-inline-size` (`20rem`, replaces the literal in `max-inline-size`) makes 26 `--ls-tooltip-*` variables (3.3, 4.8). Tests to update: `tests/styles/tooltip-css.test.ts` (centering, translate, `max-inline-size`, variable count 26) and `tests/tokens/build-theme.test.ts` (count 26).

Stage 4b (owner decision, 2026-12-08, text wrapping and customizing):

- CHANGED: the tooltip bubble uses `text-wrap: pretty` instead of `text-wrap: balance`. With `balance` a long title got balanced lines and the box stayed as wide as the max width, leaving an empty gap on the right of the text. `pretty` fills each line up to the max width and only avoids a short last line; short titles (one line) look the same. Updated in 3.3, 4.8, 4.10, the tasks and the test list; the existing CSS test that asserts `text-wrap: balance` must be changed to `pretty` by `feature-tester`.
- Customizing the tooltip (note for the stage 7 README), all through variables or a plain override, no specificity fight because every library selector is `:where()` (specificity 0):
  - Colors: `--ls-tooltip-bg`, `--ls-tooltip-fg`, `--ls-tooltip-key-border`.
  - No animation: set `--ls-tooltip-enter-duration`, `--ls-tooltip-exit-duration`, `--ls-tooltip-fade-in-duration` and `--ls-tooltip-fade-out-duration` to `0ms` (a unit is required; a bare `0` is invalid for a time), and `--ls-tooltip-travel` to `0px`. Checked in the CSS: a 0ms animation and a 0ms transition never run, so the bubble appears at its final state with no flash; on close, a 0ms `display ... allow-discrete` transition does not start, so `display: none` from the `[hidden]` rule applies at once and the bubble hides. No CSS change was needed.
  - Another animation: override `animation-name` (or the whole `animation`) on `.ls-tooltip__content`, for example `animation-name: my-pop`, or `animation: none`. A class selector (specificity 0,1,0) beats the library rules whatever the stylesheet order; keep `--ls-tooltip-enter-duration` as the duration if you want the variable to drive it.

Stage 5 (code review round 1, 2026-12-08), design changes accepted as implemented:

- `ShortcutBarContent` renders the root `div` itself (not only the inside), so an empty selection returns `null` with no empty pill, and the server and hydration render are `null` (4.5 said the same outcome; this is how it is done). `data-layout` and `ls-bar--stacked` sit on the root only; `data-size` is on the root and `size` is passed to each `ShortcutHint` (with `hideBelow="never"`, the root owns hiding).
- `size="sm"` on the bar: key caps use the small hint size and the entry label uses `--ls-font-size-md` instead of `--ls-bar-entry-font-size`. In `layout="stacked"` the key caps have a fixed `--ls-bar-key-height` (16px) whatever the size, so `size` only changes the entry labels there.
- Stacked look (owner's header look, rewritten): key caps are transparent and dimmed (`--ls-bar-key-fg`, `--ls-bar-key-border`, `--ls-bar-key-sep-color`), entry labels are small (`--ls-bar-stack-label-font-size`), dimmed (`--ls-bar-label-opacity`) and truncated with an ellipsis at `--ls-bar-stack-label-max-inline-size`. The separator dot is pinned in the gap between items by layout (an absolute `::before` as wide as `--ls-bar-stack-item-gap`, content centered), no `translate`.
- `bottom` is centered with `inset-inline: 0; margin-inline: auto; inline-size: max-content; max-inline-size: 100%` (the layout option 4.5 allowed), no translate. The bar heading has a divider (`border-inline-end`) only when a `label` is given.
- RESOLVED (owner, 2026-12-08, review 1 finding 1): the dimmed look (`--ls-bar-label-fg` at 60%, `--ls-bar-key-fg` at 50%, stacked entry labels at 35% opacity) stays the default as a documented brand exception, and is optional through the new `tone` prop (`"subtle"` | `"normal"`, 4.5). `tone="normal"` reassigns the dimmed variables to the full muted color (4.5:1). Also added: `bottom-start` and `bottom-end` cap `max-inline-size` at `100% - 2 * --ls-bar-offset`, so a very wide bar cannot overflow the viewport. README text for the tone and the ratios comes in stage 7. The contrast test for the subtle ratios is the tester's.


Stage 6a (code review round 1, 2026-12-08):

- The tray uses `--ls-toggle-radius` (`0`, variant A) instead of `--ls-radius` (4.8). Pending owner confirmation through a Chrome comparison; if the owner wants rounded trays, only the token value changes.
- Six new tokens (`--ls-toggle-option-padding-x/-y`, `-sm` pair, `--ls-toggle-option-gap`, `--ls-toggle-touch-size`) so `toggle.css` has no literal values (3.3). The mark spacing is the flex `gap` (`--ls-toggle-option-gap`), not `margin-inline-end` on `::before` (4.8); same result, and the mark never overlaps the text.
- `DEFAULT_TOGGLE_SIZE` lives in `src/react/mode/constants/mode-control-defaults.ts` next to `DEFAULT_CONTROL_MODES`.

Stage 6b (code review round 1, 2026-12-12):

- The caller `onClick` of `ShortcutModeCycle` runs first; `event.preventDefault()` in it skips the cycle (accepted, 4.6b). This is how an app vetoes a change.
- Icon files: two private extras next to the planned ones, `src/react/mode/icons/types/mode-icon-props.ts` (props of `ModeIcon`) and `src/react/mode/icons/constants/icon-view-box.ts` (the shared `"0 0 24 24"`, which 4.6c had inside `icon-shapes.ts`). Neither is exported (4.6c, 11).
- `src/react/mode/constants/mode-control-defaults.ts` is split into three one-concept files: `default-control-modes.ts`, `default-toggle-size.ts`, `default-cycle-size.ts` (the project rule is one file per concept; 11 tree and 4.6a updated by this note).
- `.ls-visually-hidden` also uses `1px` for its box (clip pattern); the "no literal length" test must allow it next to the 2px focus ring.
- The toggle option hover rule is still not wrapped in `@media (hover: hover)` (the cycle and select hover rules are). Deferred to stage 7 with a test tweak (added to the stage 7 tasks).
- `--ls-cycle-disabled-fg` on `--ls-toggle-bg` measures 4.24:1 light and 5.54:1 dark (needed 3:1); the row already exists in `tests/styles/contrast.test.ts`, no exception needed.

Stage 7 (code review round 1, 2026-12-12):

- The toggle option hover rule is now inside `@media (hover: hover)` (the 6b deferral); the toggle CSS test was updated by the tester.
- The tooltip has 26 `--ls-tooltip-*` variables (the task text said 25, before the `--ls-tooltip-max-inline-size` token); the README documents 26. The whole table (111 variables) was recomputed from `dist/theme.css`.
- README fixes found in review: the React public exports list now includes the eight components and their types; the badge `title` only replaces the hover text (the name comes from `aria-label` or `aria-labelledby`, or the combination); the dimmed key caps of `tone="subtle"` are a `stacked` layout detail, so the contrast row says "Key caps (stacked)"; the layout shift note says to pass the registry to `ShortcutProvider`; the deferred list also names the mode-aware tooltip option (spec section 13).
