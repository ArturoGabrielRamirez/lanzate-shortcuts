# Visual components and theme: tasks

Plan approved: 2026-12-07

Spec: `spec.md` (round 2, after `reviews/plan-review-1.md` and `reviews/plan-review-2.md`). Each stage is a candidate PR into `dev` (flow `feature/* -> dev -> main`),
leaves the library building and tests green, and ships small Conventional Commits. Seven numbered stages, with stage 4b added after stage 4 and stage 6 split into 6a and 6b (nine PRs), strictly sequential in the order 4, 4b, 5, 6a, 6b (stages
4 to 6b all touch `src/react/index.ts` and `scripts/build-styles.ts`, so they do not run in parallel).

Common checks for every stage: `bun test`, `bun run typecheck`, `bun run lint`, `bun run format:check`; from stage 2 also
`bun run build` and `bun run check:package`. Existing tests (`tests/core/**`, `tests/react/**`, `tests/core-env.test.ts`,
`tests/smoke.test.ts`, `tests/dist/shared-core.test.ts`) must keep passing. Every DOM test calls `setupDom` in `beforeAll` and
`cleanupDom` in `afterAll`. Every new test must pass under a plain `bun test` before any build (CI order, `ci.yml:30-32`): tests
under `tests/tokens/` and `tests/styles/` build in process and never read `dist/`; every new `tests/dist/*` file skips itself with a
message when its `dist/` file is missing (pattern of `tests/dist/shared-core.test.ts`).

Changes after owner decisions (2026-12-07): Q1 to Q7 are decided (spec section 11). `hideBelow` defaults `"touch"` for `WithShortcut` and
the bar, `"never"` for hint and badge; Q4 is now explicit dark (`.dark`, `[data-ls-color-scheme="dark"]`, `[data-ls-color-scheme="auto"]`,
light by default, no bare media block); the badge carries an `aria-label` with the full combination; no built-in text; standalone hint,
badge and toggle always render. **The whole plan is still waiting for the owner's yes; no stage starts before it.**

Changes after review 2 (short): in-process builds in tests, `entry.keys` in the bar, Q7 also covers the toggle, explicit ordered CSS list,
defined contrast pairs, no `$type` for CSS-string tokens, README note on layout shift, stage 1 gate states the Q2(a) consequence.

Later owner addition (2026-12-07): `WithShortcut` also injects `aria-describedby` (stage 4, stage 7 README, new manual check).

Owner changes after stage 1 feedback (2026-12-07): the owner saw the components in their real app. (1) `placement` is back on `WithShortcut`: `end` (default, fragment, no wrapper) plus
corner placements that overlay a badge; corners use a wrapper (spec Q8, ✅ decided: option A, the wrapper is always present while a corner placement is used, in every mode; "disabled leaves no trace" holds only for `placement="end"`). (2) `ShortcutBar` `position` gets `bottom-start` and
`bottom-end`. (3) Bar `layout="stacked"` (spec Q9, ✅ decided: a typed `layout` prop, `"inline" | "stacked"`). (4) The segmented control is the target look of the toggle; a cycle icon button is deferred.
(5) Design values: the active toggle text is white (changed on 2026-12-07, third round: brand exception to 4.5:1, see below); Lanzate's buttons and toggle options use a 4px radius (design value only). A wrapper chosen later must stay inert.
Stages 4 and 5 changed (+0.75 day in total); stages 6 and 7 got small notes. Stage 1 and the "Plan approved" line are unchanged.

Owner decisions, second round (2026-12-07): (1) **variant A is the chosen style**; stage 2 takes its values from `design/style-comparison/variants/a-industrial.css`. (2) Two more components next to the toggle, **`ShortcutModeCycle`** (one button, each click moves to the next mode) and **`ShortcutModeSelect`** (native select), all three on one private hook `useModeControl`; seven components in total; the popover menu is deferred to 0.2. (3) Default cycle icons are three SVGs drawn by us (keyboard, eye, struck-through keyboard), `aria-hidden`, overridable with `icons`, with new `--ls-icon-*` variables. (4) The three controls always render in `disabled` (Q7). (5) Look rules from the owner's real toggle, used in stages 2 and 6: muted tray, gap 4px, 1px border, padding 4px, square options, 6px square mark before the selected label (stays), letter-spacing 0.05em. Stage 6 is now "mode controls" (+0.5 day; split into 6a and 6b on 2026-12-07, see below), stage 7 README covers the three controls and building your own with `useHintMode`. The "Plan approved" line and the stage 1 `Status` line are untouched.

Owner decision, split of stage 6 (2026-12-07): stage 6 is two stages and two PRs. **6a** = the private hook `useModeControl` and `ShortcutModeToggle` (branch `feature/shortcut-mode-toggle`); **6b** = `ShortcutModeCycle`, `ShortcutModeSelect` and the three drawn icons (branch `feature/shortcut-mode-cycle-select`, depends on 6a). Stage numbers are not renumbered, stage 7 depends on 6b. Two look decisions confirmed by the owner: the disabled cycle look uses Lanzate's destructive color (light `oklch(0.577 0.245 27.325)`, dark `oklch(0.704 0.191 22.216)`), and the toggle options are square (radius 0); key caps and button-like parts keep 4px. Estimate total stays about 7.5 to 8.5 days.

Owner decisions, third round (2026-12-07): (1) the active toggle text (`--ls-toggle-active-fg`) is **white**, as in the owner's app and variant A, replacing every "dark" decision; the pair is a documented brand exception to 4.5:1 (about 3.11:1 light, 2.88:1 dark), overridable by the variable, and the contrast test asserts the known value. (2) Light `--ls-color-muted` is `oklch(0.54 0.013 58.071)`. (3) `--ls-icon-stroke` is 2px. (4) Confirmed: corner offset -4px, stack gap 2px, icons 14px and 16px, toggle padding 4px, border 1px. The "Plan approved" line and all `Status` lines are untouched.

Owner decision, fourth round (2026-12-07): a standalone **`ShortcutTooltip`** (hover and keyboard-focus tooltip: `label` always, `keys` optional as a `ShortcutHint`), its own component and its own **stage 4b** (branch `feature/shortcut-tooltip`, after stage 4, so stage 4 stays small). It does not read the hint mode: it shows in `bar`, `inline` and `disabled`. Pure CSS placement (`top`, `bottom`), no collision handling, no portal; apps with a full tooltip put a standalone `ShortcutHint` inside it. Eight components and 18 types in total; twenty-five `--ls-tooltip-*` variables (values read from the owner's app tooltip on 2026-12-07, T5 decided: coral, white, 4px, padding 6px 12px, 12px font, 10px arrow, z 150, delay 0; only the label-to-hint gap and key border are proposals; the offset and the motion were measured in Chrome on 2026-12-08); estimate +0.75 day; stage 7 depends on 4b and 6b. The "Plan approved" line and all `Status` lines are untouched.

Owner gates: the owner must first approve the whole plan. Stage 1 then ends with the owner picking a variant. Q1 to Q7 of spec section 11 are already
decided (2026-12-07): `WithShortcut` has `placement` (`end` in flow by default, plus four corners, see the note above), and the standalone hint, badge and toggle render in
`disabled`. Stages 2 to 7 do not start before the stage 1 pick. The code of stages 2 to 7 uses only what the owner picked and decided.

## Stage 1: style comparison page

Status: done (2026-12-07, 3ab157a)
Branch: `feature/style-comparison`
Depends on: none
Goal: one static page where the owner compares 4 looks of the hint and the bar, light and dark, with contrast ratios, and picks one.

Tasks:

- [x] `design/style-comparison/index.html`: one section per variant (A current industrial, B sober industrial, C minimal, D
      shadcn-like), each showing: key cap (`sm`, `md`, solid, outline, Mac and non-Mac forms, `+` separator), a hint with label
      plus keys, a badge, a button with the inline hint after it (`end`, in flow), the bar (static, inside a mock page area), the
      mode toggle with its three states
- [x] `design/style-comparison/compare.css`: page layout only (no variant values)
- [x] `design/style-comparison/variants/a-industrial.css`, `b-industrial-sober.css`, `c-minimal.css`, `d-shadcn-like.css`: each
      defines the final candidate variable names of spec 3.3 (`--ls-*`) scoped to `[data-variant="a"]`, and the rules for the
      final class names (`ls-hint`, `ls-key`, `ls-badge`, `ls-bar`, `ls-toggle`, ...), so the winner is promoted, not redrawn
- [x] `design/style-comparison/compare.js` (about 30 lines, no library): light/dark switch (sets `data-ls-color-scheme` to `light` or `dark`, plus a `.dark`-class mode and an `auto` mode to show the three signals of spec 3.3), a
      width slider or buttons (360, 768, 1280) that shows how the `data-hide-below` options would behave, and a Mac/other switch
- [x] Show the contrast ratio (text on key cap, text on bar, accent on surface) next to each variant, in light and dark, on the page
      or in its README (computed by hand or a one-off script that is not committed)
- [x] `design/style-comparison/README.md`: how to open it (double-click, no server), what each variant is, where the values come
      from (the look reference in `planning/requirements.md`, rewritten, nothing copied), the contrast table, "not shipped"
- [x] `eslint.config.js`: add `design/**` to `ignores` (hand-made `.js`, no browser globals in the flat config)
- [x] `.prettierignore`: add `design`. `tokens/` and `scripts/` stay formatted (CI `format:check`)
- [x] Confirm `design/` is not in `package.json` `files` and that `bun run build`, `lint`, `format:check` and `check:package` are unaffected
- [x] Invented demo text only ("New item", "Search", "Save", "Next"); no Lanzate source or internal names

Done criteria: the page opens from disk with no network, no console error, and no dependency; four variants are
visually distinct; light and dark work; contrast ratios are visible; `lint` and `format:check` are green with `compare.js`
present; nothing under `src/`, `package.json` or `dist` changed.

Stage tests: none (static design page). `bun test`, typecheck, lint and format check stay green.

Manual check (owner):

1. Open `design/style-comparison/index.html` in a browser.
2. Toggle light/dark and Mac/other; resize to 360 and 768 px; read the contrast ratios.
3. Pick one variant (or a mix, for example "B colors, A radius"). Q1 to Q7 are already decided. Write the pick into
   `planning/requirements.md` (the coordinator does it).

Commits:

- `docs(design): add style comparison page for hints and bar`
- `chore: ignore the design folder in eslint and prettier`

## Stage 2: tokens, `theme.css` pipeline and contrast

Status: done (2026-12-07, b2d6c56)
Branch: `feature/theme-tokens`
Depends on: stage 1 (owner pick: variant A, 2026-12-07)
Goal: `tokens/tokens.json` compiled by Style Dictionary into `dist/theme.css`, exported as `lanzate-shortcuts/theme.css`, with contrast proven.

Tasks:

- [x] `bun add -d style-dictionary` (v5); no runtime dependency added
- [x] First, a throwaway check that `bun <script using style-dictionary>` runs under Bun (ESM, node APIs). If it fails, run that one
      script with `node` and record it; do not build further until decided
- [x] `tokens/tokens.json`: DTCG tokens for the variable set of spec 3.3 with the values of **variant A** (`design/style-comparison/variants/a-industrial.css`); include the mode-control variables from the owner's real toggle: `--ls-toggle-bg` = the muted background, `--ls-toggle-gap` 4px, `--ls-toggle-padding` 4px, `--ls-toggle-border-width` 1px, `--ls-toggle-option-radius` 0 (square), `--ls-toggle-mark-size` 6px, `--ls-toggle-letter-spacing` 0.05em, and the icon variables `--ls-icon-size-sm` 14px, `--ls-icon-size-md` 16px, `--ls-icon-stroke` 2px (`dimension` type), `--ls-toggle-active-fg` white in both schemes, `--ls-hint-corner-offset` -4px, `--ls-bar-stack-gap` 2px, light `--ls-color-muted` `oklch(0.54 0.013 58.071)`, and `--ls-cycle-disabled-fg` (`color`, the owner-confirmed destructive color: light `oklch(0.577 0.245 27.325)`, dark `oklch(0.704 0.191 22.216)` in `$extensions`); literal values only (no `{...}` references);
      dark values under `$extensions["lanzate-shortcuts"].dark`; `--ls-bar-separator` value includes its quotes. `$type`: `color`,
      `dimension`, `fontFamily`, `number` where they fit; no `$type` on `--ls-bar-shadow`, `--ls-bar-blur`, `--ls-bar-separator`
      (spec 4.9). Confirm the SD5 build prints no warning
- [x] `scripts/build-tokens.ts`: `buildTheme()` (custom format `ls/css-variables`, explicit `--ls-${path.join("-")}` names, no value
      transforms, `color-scheme` per block, one dark source printed in the media query and the attribute selector, header comment) and a
      direct-run writer for `dist/theme.css`; functions only
- [x] Generator for Q4 (spec 3.3 and 4.9): blocks in this order: `:root` (light), `@media (prefers-color-scheme: dark) { [data-ls-color-scheme="auto"] }`,
      `.dark`, `[data-ls-color-scheme="dark"]`, `[data-ls-color-scheme="light"]`, each with `color-scheme`; the dark list is built once and printed
      three times; no bare `prefers-color-scheme` block and no `:root:not(...)` rule
- [x] `tests/helpers/oklch.ts`: oklch to sRGB, alpha compositing over a background, WCAG contrast ratio (pure functions)
- [x] `tests/styles/contrast.test.ts` covers the pair list of spec section 7: key-fg on key-bg, key-fg on surface (outline), bar-fg on
      bar-bg, muted on bar-bg, `toggle-active-fg` on `toggle-active-bg`, muted on `toggle-bg`, text on `toggle-bg` (select), `cycle-disabled-fg` on `toggle-bg` (non-text, 3:1, the icon is a graphic), focus on surface, borders on surface; both schemes (light and the dark values); the
      translucent bar background is composited over the surface first. Watch the coral accent: the active foreground is **white** (owner decision 2026-12-07), a documented brand exception, so this pair is asserted at the known ratio (about 3.11:1 light, 2.88:1 dark) instead of 4.5:1, and the light `--ls-color-muted` is `oklch(0.54 0.013 58.071)` so muted on `toggle-bg` passes 4.5:1; toggle options and buttons use a 4px radius (design value only)
- [x] `tsconfig.test.json`: include `scripts`
- [x] `package.json`: `exports["./theme.css"]`, scripts `build:css` and `build` (`clean`, `tsup`, `build:css`)
- [x] Run `bun run check:package`. If `attw` flags the CSS subpath, add `--exclude-entrypoints ./theme.css ./styles.css` to the script
      (also for the stage 3 file) and note it in the stage report; publint must pass without exclusions
- [x] Verify the CI Node job still passes locally with `bun run build` (CSS is built with bun only at build time)
- [x] If the contrast test fails, adjust the token values here (before any component exists) and tell the owner which ratio changed

Done criteria: `dist/theme.css` has light `:root`, `[data-ls-color-scheme="auto"]` inside the dark media query, `.dark`, `[data-ls-color-scheme="dark"]` and `[data-ls-color-scheme="light"]`, each with
`color-scheme`, and no bare `prefers-color-scheme` block; `oklch(...)` values are unchanged; nothing generated is committed; no runtime dependency; contrast ratios pass in light
and dark (4.5:1 text, 3:1 non-text); `check:package` green.

Stage tests: `tests/tokens/build-theme.test.ts` (calls `buildTheme()` in process; the three dark selector forms with identical declarations, the light block, block order, no bare media block, no `:root:not`), `tests/styles/contrast.test.ts` (both schemes),
`tests/dist/theme-css.test.ts` (skips without `dist/`) including the pack presence check (`bun pm pack --dry-run` or `npm pack`,
skips when the packer is missing) (spec section 10).

Manual check:

1. `bun run build`; open `dist/theme.css` and read the variables and the header.
2. In a scratch HTML file link `dist/theme.css` and read `getComputedStyle(document.documentElement).getPropertyValue("--ls-key-bg")`
   in the console; with no attribute it stays light even if the OS is dark; put `data-ls-color-scheme="dark"`, then a `.dark` class, then `data-ls-color-scheme="auto"` on `<html>` (follows the OS) and see each change it; check precedence (`light` attribute beats `.dark`); check native scrollbar or an `<input>` follow the scheme.

Commits:

- `build(tokens): add tokens.json and the Style Dictionary build for theme.css`
- `test(styles): check contrast of the default theme`
- `build: ship theme.css as lanzate-shortcuts/theme.css`
- `chore(deps): add style-dictionary as a dev dependency` (if the lockfile change is kept separate)

## Stage 3: ShortcutHint and the styles build

Status: done (2026-12-07, ea2f30c)
Branch: `feature/shortcut-hint`
Depends on: stage 2
Goal: `ShortcutHint` renders platform-formatted `<kbd>` combinations, styled by `dist/styles.css` (built by `scripts/build-styles.ts`).

Tasks:

- [x] `src/react/shared/join-class-names.ts`
- [x] `src/react/hint/types/` (one file each): `hint-content.ts`, `hint-size.ts`, `hint-variant.ts`, `hint-hide-below.ts`, `key-parts.ts`,
      `shortcut-hint-props.ts`
- [x] `src/react/hint/constants/hint-defaults.ts` (content, size, variant, hideBelow)
- [x] `src/react/hint/use-key-parts.ts`: memoized parse, unconditional `usePlatform()`, separator rule (spec 4.1); returns `combinationLabel` ("Ctrl + K") for the badge
- [x] `src/react/hint/shortcut-hint.tsx` (`forwardRef`, `data-slot`, `data-hide-below`, `ls-*`, nested `kbd`, gap from CSS)
- [x] `src/styles/base.css`, `hint.css` (all selectors `:where`, only `--ls-*`, `[data-hide-below]` rules, forced-colors,
      prefers-contrast) and `scripts/build-styles.ts` (`buildStyles()` concatenates the explicit ordered list
      `STYLE_FILES` from `scripts/constants/style-files.ts`, never a directory read; starts as `base`, `hint`; a listed missing
      file throws; writes `dist/styles.css`). Stages 4, 5 and 6 append `badge` and `with-shortcut`, `bar`, `toggle` in the same commit as the CSS file
- [x] `src/react/hint/use-key-parts.ts` takes a string only (the bar will pass `entry.keys`)
- [x] `package.json`: `exports["./styles.css"]`, `build:css` runs both scripts
- [x] `src/react/index.ts`: export `ShortcutHint`, `ShortcutHintProps` and the four option types

Done criteria: SSR output has `Ctrl+K` and the client switches to `⌘K` on Mac without a hydration warning; invalid `keys` throws;
`label-and-keys` with no label renders keys only; the hint renders in `disabled` mode; core entry size unchanged.

Stage tests: `tests/react/hint/shortcut-hint.test.tsx`, `shortcut-hint-ssr.test.tsx`, `tests/styles/styles-css.test.ts` (in process:
`buildTheme()` and `buildStyles()`, not `dist/`; checks the `STYLE_FILES` order), the `styles.css` pack check (skips without `dist/` or the packer)
(spec section 10).

Manual check:

1. In a scratch React app (outside the repo) import `lanzate-shortcuts/theme.css` and `lanzate-shortcuts/styles.css` from the
   built package (`bun pm pack`), render `<ShortcutHint keys="mod+k" />`.
2. Check `⌘K` on Mac, `Ctrl+K` elsewhere, light/dark, `size="sm"`, `variant="outline"`, and `hideBelow="touch"` in device mode.
3. Override `--ls-radius` in your own CSS and see it apply without `!important`.

Commits:

- `feat(react): add ShortcutHint`
- `feat(styles): add hint rules and the styles.css build`
- `build: ship styles.css as lanzate-shortcuts/styles.css`

## Stage 4: ShortcutBadge and WithShortcut

Status: done (2026-12-08, f9de8e6)
Branch: `feature/with-shortcut`
Depends on: stage 3
Goal: a badge, and a `WithShortcut` that shows a hint after the child (`end`, fragment) or on a corner (wrapper) in `inline` mode; `end` leaves nothing otherwise.

Tasks:

- [x] `src/react/hint/types/shortcut-badge-props.ts`, `with-shortcut-props.ts`, `with-shortcut-placement.ts` (`"end" | "top-start" | "top-end" | "bottom-start" | "bottom-end"`)
- [x] Corner placements (spec 4.4, Q8 option A): when `placement` is a corner, render `<span data-slot="with-shortcut" class="ls-with-shortcut" data-placement>{child}{hint}</span>`
      with the wrapper present in every mode (child always first, so it never remounts); the hint is always a `ShortcutBadge` with `data-placement` and `ls-with-shortcut__hint`;
      `appearance` and `content` ignored for corners; `wrapperClassName` joined with `joinClassNames`; `aria-keyshortcuts` and `aria-describedby` clone logic shared with `end`;
      `placement="end"` keeps the fragment and leaves nothing in `bar` and `disabled`. Q8 is decided (option A); the wrapper stays inert
- [x] `src/react/hint/shortcut-badge.tsx` (`forwardRef`, main key only, `min-inline-size`, `role="img"` with `aria-label` and `title` = full combination, caller `aria-label` and `title` win; `hideBelow` default `"never"`)
- [x] `src/react/hint/with-shortcut.tsx`: fragment `<>{child}{showHint && <Hint/>}</>`, `useHintMode` gate, unconditional `useKeyParts`,
      `visible`, `appearance`, `aria-keyshortcuts` through `cloneElement` (single element only, no overwrite, `key` and `ref` kept),
      no `aria-hidden` on the hint (spec 4.4); `useId()` called unconditionally, passed as `id` to the hint, and the same clone
      adds `aria-describedby` (existing value + the hint id, appended, no duplicate) only when the hint is rendered; nothing added otherwise
- [x] `src/styles/badge.css`, `with-shortcut.css` (all `:where`; `end`: `.ls-with-shortcut__hint` `margin-inline-start: var(--ls-hint-offset)`, vertical alignment;
      corners: `.ls-with-shortcut { position: relative; display: inline-block }` and four `[data-placement="..."]` rules with `position: absolute`, logical insets from
      `--ls-hint-corner-offset`, `pointer-events: none`); append `badge` and `with-shortcut` to `STYLE_FILES` (after `hint`)
- [x] `tokens/tokens.json` (stage 2 file, small addition here): add `--ls-hint-corner-offset` if stage 2 did not already include it (spec 3.3)
- [x] `src/react/index.ts`: export `ShortcutBadge`, `ShortcutBadgeProps`, `WithShortcut`, `WithShortcutProps`, `WithShortcutPlacement`
- [x] Apply the decided Q1, Q2 (as changed 2026-12-07), Q3, Q5 and Q7 answers: `WithShortcut` `hideBelow` default `"touch"`, `placement` default `"end"`, fragment for `end`, badge name, standalone hint and badge always render
- [x] Document the block-child note (flex row) in the component comment; the README text comes in stage 7

Done criteria: the child keeps its DOM node, state and focus across mode changes (for `end` and for every corner); with `placement="end"`, `bar` and `disabled` output is exactly the child
(no wrapper, no attribute); with a corner placement the only extra node in `bar` and `disabled` is the inert wrapper span (no hint, no ARIA, no id); `inline` shows the hint after it and adds `aria-keyshortcuts` and `aria-describedby` (pointing at the hint's id); with no hint there is no `aria-describedby` and no dangling id; a non-forwarding child still gets a readable hint.

Stage tests: `tests/react/hint/shortcut-badge.test.tsx` (including the `aria-label` and `title` with the full combination on both platforms, caller override, `role="img"`), `with-shortcut.test.tsx` (including: `aria-describedby` equals the hint's `id`; merge appends to an existing value and keeps it; no duplicate id; absent with no id in the DOM in `bar`, `disabled` and `visible={false}`; skipped with `ariaKeyShortcuts={false}`) plus the SSR/hydration case with a stable `useId` id on server and client, and the corner cases: four corners render the wrapper (`data-slot="with-shortcut"`, `data-placement`) with the child first; wrapper stays and hint absent in `bar`, `disabled` and `visible={false}`; child node, input value and focus survive mode changes; badge used whatever `appearance`/`content`; `wrapperClassName` applied; `aria-*` same as `end`; `end` still has no wrapper in every mode; corner CSS rules are `:where`-wrapped (spec section 10).

Manual check:

1. Render a button inside `WithShortcut` with `useShortcut` registered for the same keys; switch to `inline` mode in the toggle
   (or `setMode`) and see the hint after the button; try `appearance="badge"`.
2. Type text in an input wrapped by `WithShortcut`, switch modes, and confirm the text and focus stay.
3. Inspect the DOM in `bar` and `disabled`: only your element, nothing else.
3b. Wrap a nav link and an icon button with `placement="bottom-end"` (and try the other corners): the key letter sits on the corner, clicks still reach the element,
    focus and typed text survive switching between `bar`, `inline` and `disabled`, and a clipped parent (`overflow: hidden`) behaves as documented. In `disabled`, only an inert span wraps the element.
4. Set `dir="rtl"` on the page and confirm the hint flips side (also the corners: `bottom-end` goes bottom-left).
5. With NVDA and VoiceOver, focus a wrapped button in `inline` mode and check the shortcut is not announced twice in a
   bothersome way (`aria-keyshortcuts` plus the description). If it is, decide whether to keep only one of the two and record the decision in spec 4.4 and 7.

Commits:

- `feat(react): add ShortcutBadge`
- `feat(react): add WithShortcut as a fragment`
- `feat(react): add corner placements to WithShortcut`
- `feat(styles): add badge and inline hint rules`
- `feat(styles): add corner placement rules`

## Stage 4b: ShortcutTooltip

Status: done (2026-12-08, 518a41d)
Branch: `feature/shortcut-tooltip`
Depends on: stage 4 (merge order 4, 4b, 5; the stage 3 `ShortcutHint` and `STYLE_FILES` are used)
Goal: a standalone hover and focus tooltip with a title and an optional shortcut, independent of the hint mode, positioned with CSS only.

Size note: about 8 source files (component, state hook, 3 type files, 1 constants file, `tooltip.css`, the barrel) plus the token edit and two README bullets.

Tasks:

- [x] `src/react/tooltip/types/`: `shortcut-tooltip-props.ts`, `shortcut-tooltip-placement.ts` (`"top" | "bottom"`), `use-tooltip-state-result.ts` (one file each); `src/react/tooltip/constants/tooltip-defaults.ts` (`placement` `"top"`, `size` `"md"`, `delay` 0, instant as the owner's app)
- [x] `src/react/tooltip/use-tooltip-state.ts`: private hook (spec 4.10): `hovered`, `focused`, `dismissed`, `open = (hovered || focused) && !dismissed`; hover opens after `delay` through a ref timer (`0` = at once; negative or non-finite = `0`), leave and blur close at once; focus opens at once only when `:focus-visible` matches (`try/catch`, unsupported engine = yes); blur ignores moves inside the wrapper (`relatedTarget`); touch pointers ignored (`pointerType === "touch"`); `document` `keydown` listener added only while open (effect with cleanup) and removed on close and unmount; Escape sets `dismissed` and does not call `preventDefault` or `stopPropagation`; the timer is cleared on unmount. Not exported from the barrel
- [x] `src/react/tooltip/shortcut-tooltip.tsx`: the always-rendered tree of spec 4.10 (wrapper `data-slot="tooltip"` with `data-placement`, `data-state`, `data-size`; the child first; content `role="tooltip"` with `id` from `useId()`, `hidden` while closed, `data-slot="tooltip-content"`; `tooltip-label`; a standalone `ShortcutHint` (`content="keys"`, `hideBelow="never"`, class `ls-tooltip__hint`, `size`) only when `keys` is a non-empty string); `cloneElement` of a single valid element adds `aria-describedby` (append, no duplicate) and, with `keys`, `aria-keyshortcuts` (not overwritten; `usePlatform()` always called, `getAriaKeyShortcuts` in a `useMemo`); `key` and `ref` of the child kept; no `useHintMode`, no registry, no storage; component comment documents the no-collision and no-portal limit and the standalone `ShortcutHint` alternative
- [x] `src/styles/tooltip.css` (all selectors `:where`, only `--ls-*`): wrapper `position: relative; display: inline-block`; content `position: absolute`, max-content with `max-inline-size`, colors, radius, padding, `font-size: var(--ls-tooltip-font-size)` with `text-wrap: pretty`, `z-index` from the variables, **no `display` declaration on `.ls-tooltip__content`** plus the `[hidden] { display: none }` guard; `top` and `bottom` placement by `data-placement`, centered with physical `left: 50%` and `translate: -50% 0`; the transparent `::before` hover bridge (`block-size` = the offset, 10px); the `::after` arrow (10px square, `rotate: 45deg`, 2px radius, same background, its center `--ls-tooltip-arrow-inset` (2px) inside the edge facing the element, per placement; no extra DOM node); the measured animation (spec 4.8): enter is the `ls-tooltip-enter` keyframe animation (340ms, `cubic-bezier(0.2, 0.9, 0.3, 1)`: 6px, scale 0.92 to 1.03 to 1, rotate -3deg then 2deg then 0, every keyframe keeps `translate: -50%`) started when `hidden` is removed, exit is a 130ms ease-in transition on the `[hidden]` rule (opacity, translate, scale, `display ... allow-discrete`), `transform-origin` toward the element; all of it inside `@media (prefers-reduced-motion: no-preference)`, with `reduce` a plain fade (120ms in, 100ms out); the `[hidden]` guard also sets `opacity: 0`; local `--ls-key-*` overrides inside the content so the key caps read on coral; `forced-colors` and `prefers-contrast`; append `tooltip` to `STYLE_FILES` (after `with-shortcut`) in the same commit
- [x] `tokens/tokens.json` (stage 2 file, small addition): the twenty-five `--ls-tooltip-*` variables of spec 3.3: `bg` (the literal of `--ls-color-accent` in each scheme), `fg` white, `radius` `0.25rem`, `padding-x` `0.75rem`, `padding-y` `0.375rem`, `font-size` `0.75rem`, `offset` `10px` (needs a unit: it is used inside `calc()`), `arrow-size` `10px`, `arrow-radius` `2px`, `arrow-inset` `2px`, `z` `150` (`number`), `gap` `0.5rem`, `key-border` (white at about 60% alpha), `travel` `0.375rem`, and the measured animation values `enter-duration` `340ms`, `enter-easing`, `enter-scale-from` `0.92`, `enter-scale-peak` `1.03`, `enter-rotate-peak` `-3deg`, `enter-rotate-settle` `2deg`, `enter-overshoot` `0.2`, `exit-duration` `130ms`, `exit-scale` `0.95`, `fade-in-duration` `120ms`, `fade-out-duration` `100ms` (the former `duration` is removed). **Values read from the owner's app tooltip (spec 11 T5, decided)**; only `gap` and `key-border` are proposals to mark in the stage report; literal values only, `$type` per spec 4.9. Confirm the SD5 build still prints no warning
- [x] `src/react/index.ts`: export `ShortcutTooltip`, `ShortcutTooltipProps`, `ShortcutTooltipPlacement`
- [x] README bullet (`README.md` and `README.es.md`): one bullet in the component list: "`ShortcutTooltip`: a hover and focus tooltip with a title and an optional shortcut; works in every hint mode; CSS positioning only (no collision handling, no portal)". The full section, the limit text and the "put a `ShortcutHint` inside your own tooltip" example stay in stage 7
- [x] Apply the owner decisions T1 to T5 as decided (T5 decided from the owner's app, 2026-12-07); mark the two remaining proposed token values (`gap`, `key-border`) in the stage report

Done criteria: the tooltip opens on hover (after `delay`) and on keyboard focus, closes on leave, blur and Escape, stays open while the pointer is over it, and does the same in `bar`, `inline` and `disabled`; `role="tooltip"` and `aria-describedby` point at an id that exists in the DOM in every state; `aria-keyshortcuts` only with `keys`; label-only without `keys`; the server markup equals the first client render (closed, `hidden`); no listener or timer outlives the component; `useTooltipState` is not in the barrel; `tooltip.css` has no hard-coded values and every selector is `:where`-wrapped; the library builds and all earlier tests pass.

Stage tests: `tests/react/tooltip/shortcut-tooltip.test.tsx`, `shortcut-tooltip-ssr.test.tsx`, the tooltip checks added to `tests/styles/styles-css.test.ts`, `tests/styles/contrast.test.ts` (white on coral asserted at the known ratios) and `tests/tokens/build-theme.test.ts` (spec section 10, row 4b). New in this round: a reduced-motion check (the opacity transition is outside the `no-preference` block, every movement rule is inside it, so `reduce` leaves only a fade), an arrow check (the `::after` arrow rules for both placements; the `::before` bridge `block-size` uses the arrow size, so the arrow does not break the hoverable bridge), `text-wrap: pretty`, the default `delay` of 0 (`pointerenter` opens at once with no prop), and the token values (padding, font size, offset 0, arrow, z 150 above `--ls-bar-z`).

Manual check:

1. Wrap an icon button with `<ShortcutTooltip label="Save" keys="mod+s">` and another with only a `label`; hover (it opens at once, delay 0; also try `delay={300}`), move the pointer across the arrow onto the tooltip (it stays), leave (it closes).
2. Tab to the button (it opens at once), press Escape (it closes, focus stays), Tab away and back (it reopens). Click the button with the mouse (it does not stay open after the pointer leaves).
3. Switch the hint mode to `bar`, `inline` and `disabled` with the toggle: the tooltip looks and behaves the same in all three.
4. Try `placement="bottom"`, `size="sm"`, light and dark; compare it side by side with the owner's real tooltip (coral background, white text, 4px radius, padding 6px 12px, 12px font, arrow, z 150) and adjust only the two proposals (label-to-hint gap, key border). Check the motion against the app: the bubble sits 10px from the element, the arrow tip about 5px from it, the enter (340ms, small overshoot with scale and a slight rotation) and the quick exit (130ms), in both placements. Turn on `prefers-reduced-motion: reduce` in the browser devtools: the tooltip only fades (120ms in, 100ms out), with no movement, scale or rotation; check the arrow points at the element in both placements.
5. Put the button near the top edge and inside an `overflow: hidden` box and confirm the documented limit (it clips or overflows, no flip).
6. With NVDA and VoiceOver, focus the button: check the label and the shortcut are read once, not twice in a bothersome way; if they are, decide whether to keep only one of `aria-keyshortcuts` and the description and record it in spec 4.10 and 7.
7. In device mode (touch), tap the button: it does not open; with a Bluetooth keyboard, focus opens it.

Commits:

- `feat(react): add ShortcutTooltip`
- `feat(styles): add tooltip rules and tokens`
- `docs: add the ShortcutTooltip bullet to the READMEs`

## Stage 5: contextual bar

Status: done (2026-12-08, bf351fa)
Branch: `feature/shortcut-bar`
Depends on: stage 4
Goal: the bar lists the active shortcuts in `bar` mode and renders nothing in the other modes.

Tasks:

- [x] `src/react/bar/types/`: `shortcut-bar-props.ts`, `shortcut-bar-position.ts` (`"bottom" | "bottom-start" | "bottom-end" | "static"`), `shortcut-bar-layout.ts` (`"inline" | "stacked"`, spec Q9, decided), `select-bar-options.ts`
- [x] `src/react/bar/constants/bar-defaults.ts`
- [x] `src/react/bar/select-bar-entries.ts` (pure function: `scopes`, drop unlabeled, registry order)
- [x] `src/react/bar/shortcut-bar.tsx` (mode gate) and `shortcut-bar-content.tsx` (registry subscription, labels through
      `registry.getLabel`, `ShortcutHint` per entry with `keys={entry.keys}` (a string, not `entry.parsed`), `aria-labelledby` via `useId`)
- [x] `src/styles/bar.css`: placement as plain `:where([data-position="..."])` rules for `bottom` (fixed, centered), `bottom-start` and `bottom-end` (fixed, logical
      `inset-inline-start` / `-end` from `--ls-bar-offset`), and **no positioning rule at all for `static`**; users override with their own className or `--ls-bar-*`;
      `[data-layout="stacked"]` rules (item as a column, key above label through `order`, `gap: var(--ls-bar-stack-gap)`); middle-dot separator through `--ls-bar-separator`,
      blur, forced-colors, hide-below; append `bar` to `STYLE_FILES`
- [x] `shortcut-bar.tsx`: `position` default `"bottom"`, `layout` default `"inline"`; emit `data-position`, `data-layout`, `ls-bar--<position>`, `ls-bar--stacked`
- [x] `tokens/tokens.json`: add `--ls-bar-stack-gap` if not already there (spec 3.3)
- [x] `src/react/index.ts`: export `ShortcutBar`, `ShortcutBarProps`, `ShortcutBarPosition`, `ShortcutBarLayout`, `ShortcutBarTone`
- [x] Apply the decided Q1 and Q6 answers: `hideBelow` default `"touch"`, no default heading text, entry labels only through `registry.getLabel` (so `resolveLabel` does i18n)
- [x] Owner decision 2026-12-08 (review 1, finding 1): `tone?: "subtle" | "normal"` (default `"subtle"`, the dimmed look as a documented brand exception) on `ShortcutBar`; emit `data-tone`; `src/react/bar/types/shortcut-bar-tone.ts`, default in `bar-defaults.ts`, `ShortcutBarTone` exported from the barrel; `bar.css` rule `:where(.ls-bar[data-tone="normal"])` reassigns the dimmed variables to the full muted color (4.5:1). Also finding 6: `bottom-start` and `bottom-end` `max-inline-size: calc(100% - 2 * var(--ls-bar-offset))`, finding 3: comment reworded

Done criteria: the bar updates when a scope is pushed or a shortcut unregisters; `inline` and `disabled` render `null` and hold no
registry subscription; empty selection renders `null`.

Stage tests: `tests/react/bar/select-bar-entries.test.ts`, `shortcut-bar.test.tsx` (including `data-position` for the four values, `data-layout`, and an in-process `bar.css` check that position and layout rules are `:where`-wrapped and `static` has no positioning declaration), bar SSR/hydration case (spec section 10).

Manual check:

1. Mount `ShortcutProvider`, a few `useShortcut` calls in two scopes (`useShortcutScope` for the second) and the bar.
2. Push and pop the scope and watch the bar content change; set `inline` and `disabled` through `setMode` and reload (mode persists).
2b. Try `position` `bottom`, `bottom-start`, `bottom-end` and `static`; with `static`, place it with your own CSS; override `--ls-bar-offset` and a class to confirm no `!important` is needed; try `layout="stacked"` (key above its label).
3. In device mode at 360 px confirm the bar hides with `hideBelow="touch"` on a touch device and shows at the same width on desktop.

Commits:

- `feat(react): add ShortcutBar and the select-bar-entries helper`
- `feat(styles): add bar rules`

## Stage 6a: shared hook and ShortcutModeToggle

Status: done (2026-12-12, c3a2f7c)
Branch: `feature/shortcut-mode-toggle`
Depends on: stage 5
Goal: the private hook `useModeControl` and the segmented `ShortcutModeToggle`, controlled or uncontrolled, visible in `disabled`, with the owner's look rules in `toggle.css`.

Split note (owner, 2026-12-07): the old single stage 6 (about 16 source files) is two PRs. This one is about 8 source files.

Tasks:

- [x] `src/react/mode/types/`: `use-mode-control-options.ts`, `use-mode-control-result.ts`, `shortcut-mode-toggle-props.ts` (one file each); `src/react/mode/constants/mode-control-defaults.ts`
- [x] `src/react/mode/use-mode-control.ts`: private hook (spec 4.6a): unconditional `useHintMode()`, `modes` resolution (default `HINT_MODES`, `isHintMode`, no duplicates), controlled `value` wins, `select(mode)` and `next()` (wraps, first mode when current is outside `modes`), `onChange` in both cases. `next()` is built here although only 6b uses it, so the hook is written and tested once. Not exported from the barrel
- [x] `src/react/mode/shortcut-mode-toggle.tsx` on the hook (native buttons with `aria-pressed`, `data-active-mode`, `data-option`, `data-active`, `modes`, `labels` fallback to the mode id)
- [x] `src/styles/toggle.css` (spec 4.8), toggle part only: segmented control with the owner's look rules recorded here: tray `--ls-toggle-bg`, `--ls-toggle-gap` 4px, `--ls-toggle-border-width` 1px, `--ls-toggle-padding` 4px, **square options (radius 0) through `--ls-toggle-option-radius`, confirmed by the owner**, `letter-spacing: var(--ls-toggle-letter-spacing)` 0.05em, 6px square mark `::before` on `[data-active]` (the mark stays); key caps and button-like parts elsewhere keep the 4px radius; focus ring; forced-colors; every selector `:where()`; append `toggle` to `STYLE_FILES` in the same commit
- [x] `tokens/tokens.json`: confirm the toggle variables added in stage 2 (spec 3.3), including `--ls-toggle-active-fg` white (the active option text is white, owner 2026-12-07); add any that are missing
- [x] Q7 option (a), decided: the toggle always renders, including in `disabled`; no built-in text, `labels` with mode-id fallback (Q6)
- [x] `src/react/index.ts`: export `ShortcutModeToggle` and `ShortcutModeToggleProps`

Done criteria: the toggle renders in all modes, writes the persisted store when uncontrolled and does not touch it when controlled; `useModeControl` is not in the barrel; `toggle.css` has no hard-coded values, every selector is `:where`-wrapped, options are square and the selected option shows the 6px mark; the library builds and all earlier tests pass.

Stage tests: `tests/react/mode/use-mode-control.test.tsx` (through a probe, includes `next()` and the one-mode and out-of-`modes` cases), `shortcut-mode-toggle.test.tsx`, its SSR/hydration case, and the toggle checks added to `tests/styles/styles-css.test.ts` (`toggle.css` `:where`-wrapped, every `var(--ls-*)` exists in `buildTheme()`, tray, square-option and mark declarations present) (spec section 10).

Manual check:

1. Mount the toggle with the bar and a `WithShortcut` button; switch `bar`, `inline`, `disabled` and reload (mode persists).
2. Navigate with Tab, Enter and Space; check the focus ring, the tray, the square options and the 6px mark on the selected option, light and dark.
3. Confirm the toggle stays visible in `disabled` and brings the hints back.

Commits:

- `feat(react): add the useModeControl hook`
- `feat(react): add ShortcutModeToggle`
- `feat(styles): add toggle rules`

## Stage 6b: ShortcutModeCycle, ShortcutModeSelect and the drawn icons

Status: done (2026-12-12, 577ae1d)
Branch: `feature/shortcut-mode-cycle-select`
Depends on: stage 6a
Goal: the cycle button with three drawn icons and the native select, on the hook from 6a, all visible in `disabled`, in sync with the toggle.

Size note: about 9 source files (2 components, 3 type files, icons: 1 component, 1 type, 1 constants, plus the `toggle.css` additions and the barrel).

Tasks:

- [x] `src/react/mode/types/`: `shortcut-mode-cycle-props.ts`, `shortcut-mode-select-props.ts`, `shortcut-mode-icons.ts` (one file each)
- [x] `src/react/mode/shortcut-mode-cycle.tsx` (spec 4.6b): one `<button type="button" data-slot="mode-cycle">`, `data-active-mode`, `data-size`, current mode icon (`icons?.[mode] ?? <ModeIcon/>`) in an `aria-hidden` wrapper, visually hidden `aria-live="polite"` label from `labels[mode]` (fallback: mode id) as the accessible name, caller `aria-label` wins, `forwardRef`, no `aria-pressed`, `modes` default order `bar -> inline -> disabled -> bar`
- [x] `src/react/mode/shortcut-mode-select.tsx` (spec 4.6d): native `<select data-slot="mode-select">` with one `<option>` per mode, text from `labels` (string) or the mode id, internal event handling with `isHintMode`, `onChange(mode)`, `forwardRef`; native `size` omitted from the props
- [x] `src/react/mode/icons/`: `mode-icon.tsx` (function component), `types/icon-shape.ts`, `constants/icon-shapes.ts`; three hand-drawn 24-grid SVGs (keyboard, eye, struck-through keyboard), `aria-hidden="true"`, `focusable="false"`, `currentColor`, size and stroke from CSS; **drawn here, not copied from lucide or any set**; private
- [x] `src/styles/toggle.css` (same file as 6a, new rules): `.ls-cycle`, `.ls-mode-icon`, `.ls-select`, `.ls-visually-hidden` (clip pattern, not `display: none`), focus ring, forced-colors; every selector `:where()`. **Disabled cycle look (owner, confirmed 2026-12-07):** when `data-active-mode="disabled"` the cycle button icon and border use Lanzate's destructive color through `--ls-cycle-disabled-fg` (light `oklch(0.577 0.245 27.325)`, dark `oklch(0.704 0.191 22.216)`, exact values from the owner, variable defined in stage 2 and confirmed here); no other mode changes color; the icon stays `aria-hidden` and the name still comes from the label, so color is never the only signal (the struck-through icon also shows it). Key caps and button-like parts keep the 4px radius; only toggle options are square
- [x] `tokens/tokens.json`: confirm the icon variables (`--ls-icon-size-sm` 14px, `--ls-icon-size-md` 16px, `--ls-icon-stroke` 2px) and `--ls-cycle-disabled-fg` added in stage 2; add any that are missing
- [x] Q7 option (a), decided: cycle and select always render, including in `disabled`; no built-in text, `labels` with mode-id fallback (Q6)
- [x] `src/react/index.ts`: export `ShortcutModeCycle`, `ShortcutModeSelect`, their two props types and `ShortcutModeIcons`

Done criteria: the cycle and the select render in all modes, write the persisted store when uncontrolled and do not touch it when controlled; a change in one of the three controls shows in the others; the cycle button follows `bar -> inline -> disabled -> bar` and shows the icon of the current mode, in the destructive color in `disabled`; icons are `aria-hidden`; `useModeControl` and `ModeIcon` are not in the barrel; `toggle.css` has no hard-coded values and every selector is `:where`-wrapped.

Stage tests: `tests/react/mode/shortcut-mode-cycle.test.tsx`, `shortcut-mode-select.test.tsx`, the icons test, their SSR/hydration cases, a sync test (toggle, cycle and select mounted together), and the cycle, select and icon checks added to `tests/styles/styles-css.test.ts` (including `.ls-visually-hidden` without `display: none`, and the `--ls-cycle-disabled-fg` use on `[data-active-mode="disabled"]`) (spec section 10).

Manual check:

1. Mount the three controls with the bar and a `WithShortcut` button; switch with each control and reload (mode persists); confirm the three stay in sync.
2. Click the cycle button three times and see `bar -> inline -> disabled -> bar`, with the icon changing (keyboard, eye, struck-through keyboard) and the destructive color in `disabled`, light and dark; try `icons` with your own SVG for one mode.
3. Navigate each control with Tab, Enter and Space (select: arrows); check the focus ring.
4. With NVDA or VoiceOver on the cycle button, check the new name is announced after a click (spec 7); record the result.

Commits:

- `feat(react): add ShortcutModeCycle with drawn default icons`
- `feat(react): add ShortcutModeSelect`
- `feat(styles): add cycle, select and icon rules`

## Stage 7: polish, packaging proof and docs

Status: done (2026-12-14, 9e523dd)
Branch: `feature/visual-polish`
Depends on: stage 6b (which needs 6a) and stage 4b
Goal: packaging proven end to end, the three modes work together, README documents the components.

Tasks:

- [x] `tests/dist/` checks: `exports` resolves `./theme.css`, `./styles.css`; the react entry exports the eight components (and not `useModeControl` or `useTooltipState`)
- [x] End-to-end test: provider, `useShortcut`, `WithShortcut`, bar, `ShortcutTooltip` and the three mode controls together, in the three modes (the tooltip behaves the same in all three)
- [x] `src/styles/toggle.css` (deferred from stage 6b review 1, 2026-12-12): wrap the toggle option hover rule `:where(.ls-toggle__option:hover:not([data-active]))` in `@media (hover: hover)` like the cycle and select hover rules, and update the toggle CSS test that expects it unwrapped
- [x] Re-run the contrast test (both schemes) against the final tokens; adjust token values only if something changed since stage 2
- [x] Record bundle sizes before and after (`dist/core/index.js` unchanged; `dist/react/index.js` growth) in the stage report
- [x] README (en) and `README.es.md`, bar `tone` (owner, 2026-12-08): document `tone="subtle"` (default, dimmed look, a documented brand exception with ratios about 2.22:1 heading, 1.91:1 key caps, 1.56:1 stacked labels in light and 3.28:1, 2.63:1, 1.88:1 in dark) and `tone="normal"` (full muted color, 4.5:1), plus the bar `size="sm"` stacked note and the narrow-width wrap note
- [x] README (en) and `README.es.md`: a "Mode controls" section: the three controls (`ShortcutModeToggle`, `ShortcutModeCycle`, `ShortcutModeSelect`) with a short example each, their props (`modes`, `labels`, `value` / `onChange`, `icons` and `size` for the cycle button), that all three always render in `disabled`, the cycle accessible name from `labels`, and **how to build your own control with the public `useHintMode` and `HINT_MODES`** (`useModeControl` is private); the popover menu is planned for 0.2. Also: install, the two CSS imports, a short example of each component, the variables table (including the `--ls-toggle-*` and `--ls-icon-*` variables), the
      dark mode section (Q4: light by default; `.dark`, `data-ls-color-scheme="dark"` and `="auto"`; precedence explicit attribute > `.dark` > `auto`; no signal = light), the `touch` limitation (a tablet with a Bluetooth keyboard and no mouse may report a coarse pointer and stay hidden; `hideBelow="never"` fixes it; first-keydown detection is planned for 0.2), the i18n section (Q6: no built-in text; bar `label`, toggle `labels`, entry labels through `registry.getLabel` / `resolveLabel`), the block-child flex-row tip, the `placement` section (`end` vs corners, corner wrapper trace in `bar` and `disabled`, `wrapperClassName`, `overflow: hidden` clipping, keep `placement` static), a "Tooltip" section (`ShortcutTooltip`: props, always shows in every mode, label-only form, keyboard and Escape behavior, touch shows on focus only, **the CSS-only limit: no collision handling and no portal, so it can clip or overflow; if your app already has a full tooltip, put a standalone `ShortcutHint` inside its content, which also works in every mode**, the twenty-six `--ls-tooltip-*` variables, the arrow, the reduced-motion behavior and the default `delay` of 0, forward props to your root), the bar `position` values and how to override or drop the placement (zero-specificity CSS, `static`, `--ls-bar-*`), bar `layout`, "custom components must forward props to get `aria-keyshortcuts` and `aria-describedby`" (the hint is described by id; existing `aria-describedby` values are kept and the hint id appended; the shortcut is never in the accessible name; the final wording follows the stage 4 screen reader decision),
      deferred items (13, including first-keydown detection), known limits (fixed bar under transforms), and the layout shift note: a stored `inline` mode makes
      the hint appear after hydration, which moves the child's neighbours; mention the option of an app-level default mode The code reviewer brings the docs up to date
- [x] `agent-os/plan.md`: mark phase 3 done and note the decisions

Done criteria: `bun run build`, `check:package` and `test:dist` pass; privacy search of the new files finds no internal data.

Stage tests: as listed under tasks.

Manual check (owner):

1. Screen reader pass (NVDA or VoiceOver) over a page with the three modes: hints are not read badly or twice, the bar is not noisy.
1b. Check the badge is read as the full combination ("Ctrl + K"), not only "K". Check the cycle button announces its new name after each click and the select reads its options.
2. Windows high-contrast mode and `prefers-contrast: more` in the browser dev tools.
3. Mac: confirm `⌘` forms. Open items from earlier manual checks (IME, Mac) stay tracked in memory notes.

Commits:

- `test(dist): check css exports and component exports`
- `test(react): add an end-to-end test of the visual components`
- `docs: document components, theme and CSS imports`

## Estimate

| Stage | Estimate | Main uncertainty |
|---|---|---|
| 1 Comparison page | 1 day | Polish per variant; owner turnaround at the gate is extra and not counted |
| 2 Tokens, `theme.css`, contrast | 1 day | Style Dictionary 5 under Bun, attw on CSS, contrast fixes |
| 3 ShortcutHint and styles build | 1 day | CSS for nested `kbd` and the build script |
| 4 Badge and WithShortcut | 1.25 days (was 0.75, +0.5 for corner placements) | `cloneElement` edge cases, non-forwarding child test, wrapper stability and focus tests, corner CSS |
| 4b ShortcutTooltip | 0.75 day | Escape and hover/focus state tests with timers, `hidden` plus CSS interplay, hover bridge, white-on-coral key caps, arrow and bridge, enter/exit animation with the reduced-motion rule; values already decided from the owner's app (four small proposals left) |
| 5 Bar | 1.25 days (was 1, +0.25 for two positions and the stacked layout) | Subscription gate, live-registry tests |
| 6a Hook and ShortcutModeToggle | 0.5 day | Controlled/uncontrolled in one hook, the owner's look rules in `toggle.css` |
| 6b Cycle, select and drawn icons | 0.5 day (6a and 6b together are the old 1-day stage 6; the extra PR overhead is absorbed by the slack) | Live-region name on the cycle button, drawing the three SVGs, the destructive disabled color |
| 7 Polish and docs | 1 day | Two READMEs, e2e test, packaging checks |
| Total | 8.25 to 9.25 days (was 7.5 to 8.5, +0.75 for the tooltip stage) | |

Assumptions: the owner picks a variant in one round; stages run in sequence; each stage includes implementer, reviewer and tester
passes, with one review round and some slack for a second; Q1 to Q7 are decided (Q4 adds a little generator and test work in stage 2, within the 1 day). Owner latency is not counted.
