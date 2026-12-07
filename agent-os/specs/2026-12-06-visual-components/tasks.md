# Visual components and theme: tasks

Plan approved: 2026-12-07

Spec: `spec.md` (round 2, after `reviews/plan-review-1.md` and `reviews/plan-review-2.md`). Each stage is a candidate PR into `dev` (flow `feature/* -> dev -> main`),
leaves the library building and tests green, and ships small Conventional Commits. Seven stages, strictly sequential (stages
4 to 6 all touch `src/react/index.ts` and `scripts/build-styles.ts`, so they do not run in parallel).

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

Owner gates: the owner must first approve the whole plan. Stage 1 then ends with the owner picking a variant. Q1 to Q7 of spec section 11 are already
decided (2026-12-07): there is **no position prop in 0.1** (only `end`, in flow), and the standalone hint, badge and toggle render in
`disabled`. Stages 2 to 7 do not start before the stage 1 pick. The code of stages 2 to 7 uses only what the owner picked and decided.

## Stage 1: style comparison page

Status: pending
Branch: `feature/style-comparison`
Depends on: none
Goal: one static page where the owner compares 4 looks of the hint and the bar, light and dark, with contrast ratios, and picks one.

Tasks:

- [ ] `design/style-comparison/index.html`: one section per variant (A current industrial, B sober industrial, C minimal, D
      shadcn-like), each showing: key cap (`sm`, `md`, solid, outline, Mac and non-Mac forms, `+` separator), a hint with label
      plus keys, a badge, a button with the inline hint after it (`end`, in flow), the bar (static, inside a mock page area), the
      mode toggle with its three states
- [ ] `design/style-comparison/compare.css`: page layout only (no variant values)
- [ ] `design/style-comparison/variants/a-industrial.css`, `b-industrial-sober.css`, `c-minimal.css`, `d-shadcn-like.css`: each
      defines the final candidate variable names of spec 3.3 (`--ls-*`) scoped to `[data-variant="a"]`, and the rules for the
      final class names (`ls-hint`, `ls-key`, `ls-badge`, `ls-bar`, `ls-toggle`, ...), so the winner is promoted, not redrawn
- [ ] `design/style-comparison/compare.js` (about 30 lines, no library): light/dark switch (sets `data-ls-color-scheme` to `light` or `dark`, plus a `.dark`-class mode and an `auto` mode to show the three signals of spec 3.3), a
      width slider or buttons (360, 768, 1280) that shows how the `data-hide-below` options would behave, and a Mac/other switch
- [ ] Show the contrast ratio (text on key cap, text on bar, accent on surface) next to each variant, in light and dark, on the page
      or in its README (computed by hand or a one-off script that is not committed)
- [ ] `design/style-comparison/README.md`: how to open it (double-click, no server), what each variant is, where the values come
      from (the look reference in `planning/requirements.md`, rewritten, nothing copied), the contrast table, "not shipped"
- [ ] `eslint.config.js`: add `design/**` to `ignores` (hand-made `.js`, no browser globals in the flat config)
- [ ] `.prettierignore`: add `design`. `tokens/` and `scripts/` stay formatted (CI `format:check`)
- [ ] Confirm `design/` is not in `package.json` `files` and that `bun run build`, `lint`, `format:check` and `check:package` are unaffected
- [ ] Invented demo text only ("New item", "Search", "Save", "Next"); no Lanzate source or internal names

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

Status: pending
Branch: `feature/theme-tokens`
Depends on: stage 1 (owner pick)
Goal: `tokens/tokens.json` compiled by Style Dictionary into `dist/theme.css`, exported as `lanzate-shortcuts/theme.css`, with contrast proven.

Tasks:

- [ ] `bun add -d style-dictionary` (v5); no runtime dependency added
- [ ] First, a throwaway check that `bun <script using style-dictionary>` runs under Bun (ESM, node APIs). If it fails, run that one
      script with `node` and record it; do not build further until decided
- [ ] `tokens/tokens.json`: DTCG tokens for the variable set of spec 3.3 with the picked values; literal values only (no `{...}` references);
      dark values under `$extensions["lanzate-shortcuts"].dark`; `--ls-bar-separator` value includes its quotes. `$type`: `color`,
      `dimension`, `fontFamily`, `number` where they fit; no `$type` on `--ls-bar-shadow`, `--ls-bar-blur`, `--ls-bar-separator`
      (spec 4.9). Confirm the SD5 build prints no warning
- [ ] `scripts/build-tokens.ts`: `buildTheme()` (custom format `ls/css-variables`, explicit `--ls-${path.join("-")}` names, no value
      transforms, `color-scheme` per block, one dark source printed in the media query and the attribute selector, header comment) and a
      direct-run writer for `dist/theme.css`; functions only
- [ ] Generator for Q4 (spec 3.3 and 4.9): blocks in this order: `:root` (light), `@media (prefers-color-scheme: dark) { [data-ls-color-scheme="auto"] }`,
      `.dark`, `[data-ls-color-scheme="dark"]`, `[data-ls-color-scheme="light"]`, each with `color-scheme`; the dark list is built once and printed
      three times; no bare `prefers-color-scheme` block and no `:root:not(...)` rule
- [ ] `tests/helpers/oklch.ts`: oklch to sRGB, alpha compositing over a background, WCAG contrast ratio (pure functions)
- [ ] `tests/styles/contrast.test.ts` covers the pair list of spec section 7: key-fg on key-bg, key-fg on surface (outline), bar-fg on
      bar-bg, muted on bar-bg, `toggle-active-fg` on `toggle-active-bg`, focus on surface, borders on surface; both schemes (light and the dark values); the
      translucent bar background is composited over the surface first. Watch the coral accent: the active foreground must be dark
      or the accent darker
- [ ] `tsconfig.test.json`: include `scripts`
- [ ] `package.json`: `exports["./theme.css"]`, scripts `build:css` and `build` (`clean`, `tsup`, `build:css`)
- [ ] Run `bun run check:package`. If `attw` flags the CSS subpath, add `--exclude-entrypoints ./theme.css ./styles.css` to the script
      (also for the stage 3 file) and note it in the stage report; publint must pass without exclusions
- [ ] Verify the CI Node job still passes locally with `bun run build` (CSS is built with bun only at build time)
- [ ] If the contrast test fails, adjust the token values here (before any component exists) and tell the owner which ratio changed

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

Status: pending
Branch: `feature/shortcut-hint`
Depends on: stage 2
Goal: `ShortcutHint` renders platform-formatted `<kbd>` combinations, styled by `dist/styles.css` (built by `scripts/build-styles.ts`).

Tasks:

- [ ] `src/react/shared/join-class-names.ts`
- [ ] `src/react/hint/types/` (one file each): `hint-content.ts`, `hint-size.ts`, `hint-variant.ts`, `hint-hide-below.ts`, `key-parts.ts`,
      `shortcut-hint-props.ts`
- [ ] `src/react/hint/constants/hint-defaults.ts` (content, size, variant, hideBelow)
- [ ] `src/react/hint/use-key-parts.ts`: memoized parse, unconditional `usePlatform()`, separator rule (spec 4.1); returns `combinationLabel` ("Ctrl + K") for the badge
- [ ] `src/react/hint/shortcut-hint.tsx` (`forwardRef`, `data-slot`, `data-hide-below`, `ls-*`, nested `kbd`, gap from CSS)
- [ ] `src/styles/base.css`, `hint.css` (all selectors `:where`, only `--ls-*`, `[data-hide-below]` rules, forced-colors,
      prefers-contrast) and `scripts/build-styles.ts` (`buildStyles()` concatenates the explicit ordered list
      `STYLE_FILES` from `scripts/constants/style-files.ts`, never a directory read; starts as `base`, `hint`; a listed missing
      file throws; writes `dist/styles.css`). Stages 4, 5 and 6 append `badge` and `with-shortcut`, `bar`, `toggle` in the same commit as the CSS file
- [ ] `src/react/hint/use-key-parts.ts` takes a string only (the bar will pass `entry.keys`)
- [ ] `package.json`: `exports["./styles.css"]`, `build:css` runs both scripts
- [ ] `src/react/index.ts`: export `ShortcutHint`, `ShortcutHintProps` and the four option types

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

Status: pending
Branch: `feature/with-shortcut`
Depends on: stage 3
Goal: a badge, and a `WithShortcut` fragment that shows a hint after the child in `inline` mode and leaves nothing otherwise.

Tasks:

- [ ] `src/react/hint/types/shortcut-badge-props.ts`, `with-shortcut-props.ts`
- [ ] `src/react/hint/shortcut-badge.tsx` (`forwardRef`, main key only, `min-inline-size`, `role="img"` with `aria-label` and `title` = full combination, caller `aria-label` and `title` win; `hideBelow` default `"never"`)
- [ ] `src/react/hint/with-shortcut.tsx`: fragment `<>{child}{showHint && <Hint/>}</>`, `useHintMode` gate, unconditional `useKeyParts`,
      `visible`, `appearance`, `aria-keyshortcuts` through `cloneElement` (single element only, no overwrite, `key` and `ref` kept),
      no `aria-hidden` on the hint (spec 4.4); `useId()` called unconditionally, passed as `id` to the hint, and the same clone
      adds `aria-describedby` (existing value + the hint id, appended, no duplicate) only when the hint is rendered; nothing added otherwise
- [ ] `src/styles/badge.css`, `with-shortcut.css` (`.ls-with-shortcut__hint`: `margin-inline-start: var(--ls-hint-offset)`, vertical alignment; no absolute positioning);
      append `badge` and `with-shortcut` to `STYLE_FILES` (after `hint`)
- [ ] `src/react/index.ts`: export `ShortcutBadge`, `ShortcutBadgeProps`, `WithShortcut`, `WithShortcutProps`
- [ ] Apply the decided Q1, Q2, Q3, Q5 and Q7 answers: `WithShortcut` `hideBelow` default `"touch"`, `end` only, fragment, badge name, standalone hint and badge always render
- [ ] Document the block-child note (flex row) in the component comment; the README text comes in stage 7

Done criteria: the child keeps its DOM node, state and focus across mode changes; `bar` and `disabled` output is exactly the child
(no wrapper, no attribute); `inline` shows the hint after it and adds `aria-keyshortcuts` and `aria-describedby` (pointing at the hint's id); with no hint there is no `aria-describedby` and no dangling id; a non-forwarding child still gets a readable hint.

Stage tests: `tests/react/hint/shortcut-badge.test.tsx` (including the `aria-label` and `title` with the full combination on both platforms, caller override, `role="img"`), `with-shortcut.test.tsx` (including: `aria-describedby` equals the hint's `id`; merge appends to an existing value and keeps it; no duplicate id; absent with no id in the DOM in `bar`, `disabled` and `visible={false}`; skipped with `ariaKeyShortcuts={false}`) plus the SSR/hydration case with a stable `useId` id on server and client (spec section 10).

Manual check:

1. Render a button inside `WithShortcut` with `useShortcut` registered for the same keys; switch to `inline` mode in the toggle
   (or `setMode`) and see the hint after the button; try `appearance="badge"`.
2. Type text in an input wrapped by `WithShortcut`, switch modes, and confirm the text and focus stay.
3. Inspect the DOM in `bar` and `disabled`: only your element, nothing else.
4. Set `dir="rtl"` on the page and confirm the hint flips side.
5. With NVDA and VoiceOver, focus a wrapped button in `inline` mode and check the shortcut is not announced twice in a
   bothersome way (`aria-keyshortcuts` plus the description). If it is, decide whether to keep only one of the two and record the decision in spec 4.4 and 7.

Commits:

- `feat(react): add ShortcutBadge`
- `feat(react): add WithShortcut as a fragment`
- `feat(styles): add badge and inline hint rules`

## Stage 5: contextual bar

Status: pending
Branch: `feature/shortcut-bar`
Depends on: stage 4
Goal: the bar lists the active shortcuts in `bar` mode and renders nothing in the other modes.

Tasks:

- [ ] `src/react/bar/types/`: `shortcut-bar-props.ts`, `shortcut-bar-position.ts`, `select-bar-options.ts`
- [ ] `src/react/bar/constants/bar-defaults.ts`
- [ ] `src/react/bar/select-bar-entries.ts` (pure function: `scopes`, drop unlabeled, registry order)
- [ ] `src/react/bar/shortcut-bar.tsx` (mode gate) and `shortcut-bar-content.tsx` (registry subscription, labels through
      `registry.getLabel`, `ShortcutHint` per entry with `keys={entry.keys}` (a string, not `entry.parsed`), `aria-labelledby` via `useId`)
- [ ] `src/styles/bar.css` (positions `bottom` and `static`, middle-dot separator through `--ls-bar-separator`, blur, forced-colors, hide-below);
      append `bar` to `STYLE_FILES`
- [ ] `src/react/index.ts`: export `ShortcutBar`, `ShortcutBarProps`, `ShortcutBarPosition`
- [ ] Apply the decided Q1 and Q6 answers: `hideBelow` default `"touch"`, no default heading text, entry labels only through `registry.getLabel` (so `resolveLabel` does i18n)

Done criteria: the bar updates when a scope is pushed or a shortcut unregisters; `inline` and `disabled` render `null` and hold no
registry subscription; empty selection renders `null`.

Stage tests: `tests/react/bar/select-bar-entries.test.ts`, `shortcut-bar.test.tsx`, bar SSR/hydration case (spec section 10).

Manual check:

1. Mount `ShortcutProvider`, a few `useShortcut` calls in two scopes (`useShortcutScope` for the second) and the bar.
2. Push and pop the scope and watch the bar content change; set `inline` and `disabled` through `setMode` and reload (mode persists).
3. In device mode at 360 px confirm the bar hides with `hideBelow="touch"` on a touch device and shows at the same width on desktop.

Commits:

- `feat(react): add ShortcutBar and the select-bar-entries helper`
- `feat(styles): add bar rules`

## Stage 6: mode toggle

Status: pending
Branch: `feature/shortcut-mode-toggle`
Depends on: stage 5
Goal: the toggle switches the three modes, controlled or uncontrolled, and stays visible in `disabled`.

Tasks:

- [ ] `src/react/bar/types/shortcut-mode-toggle-props.ts`
- [ ] `src/react/bar/shortcut-mode-toggle.tsx` (controlled and uncontrolled, native buttons with `aria-pressed`, `data-active-mode`,
      `data-option`, `data-active`, `modes`, `labels` fallback to the mode id)
- [ ] `src/styles/toggle.css` (focus ring, active state, forced-colors); append `toggle` to `STYLE_FILES`
- [ ] Q7 option (a), decided: the toggle always renders, including in `disabled`; `modes` prop kept; no built-in text, `labels` prop with mode-id fallback (Q6)
- [ ] `src/react/index.ts`: export `ShortcutModeToggle`, `ShortcutModeToggleProps`

Done criteria: the toggle renders in all modes and writes the persisted store; controlled mode does not touch the store.

Stage tests: `tests/react/bar/shortcut-mode-toggle.test.tsx` plus its SSR/hydration case (spec section 10).

Manual check:

1. Mount the toggle with the bar and a `WithShortcut` button; switch `bar`, `inline`, `disabled` and reload (mode persists).
2. Navigate the toggle with Tab, Enter and Space; check the focus ring.

Commits:

- `feat(react): add ShortcutModeToggle`
- `feat(styles): add toggle rules`

## Stage 7: polish, packaging proof and docs

Status: pending
Branch: `feature/visual-polish`
Depends on: stage 6
Goal: packaging proven end to end, the three modes work together, README documents the components.

Tasks:

- [ ] `tests/dist/` checks: `exports` resolves `./theme.css`, `./styles.css`; the react entry exports the five components
- [ ] End-to-end test: provider, `useShortcut`, `WithShortcut`, bar and toggle together, in the three modes
- [ ] Re-run the contrast test (both schemes) against the final tokens; adjust token values only if something changed since stage 2
- [ ] Record bundle sizes before and after (`dist/core/index.js` unchanged; `dist/react/index.js` growth) in the stage report
- [ ] README (en) and `README.es.md`: install, the two CSS imports, a short example of each component, the variables table, the
      dark mode section (Q4: light by default; `.dark`, `data-ls-color-scheme="dark"` and `="auto"`; precedence explicit attribute > `.dark` > `auto`; no signal = light), the `touch` limitation (a tablet with a Bluetooth keyboard and no mouse may report a coarse pointer and stay hidden; `hideBelow="never"` fixes it; first-keydown detection is planned for 0.2), the i18n section (Q6: no built-in text; bar `label`, toggle `labels`, entry labels through `registry.getLabel` / `resolveLabel`), the block-child flex-row tip, "custom components must forward props to get `aria-keyshortcuts` and `aria-describedby`" (the hint is described by id; existing `aria-describedby` values are kept and the hint id appended; the shortcut is never in the accessible name; the final wording follows the stage 4 screen reader decision),
      deferred items (13, including first-keydown detection), known limits (fixed bar under transforms), and the layout shift note: a stored `inline` mode makes
      the hint appear after hydration, which moves the child's neighbours; mention the option of an app-level default mode The code reviewer brings the docs up to date
- [ ] `agent-os/plan.md`: mark phase 3 done and note the decisions

Done criteria: `bun run build`, `check:package` and `test:dist` pass; privacy search of the new files finds no internal data.

Stage tests: as listed under tasks.

Manual check (owner):

1. Screen reader pass (NVDA or VoiceOver) over a page with the three modes: hints are not read badly or twice, the bar is not noisy.
1b. Check the badge is read as the full combination ("Ctrl + K"), not only "K".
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
| 4 Badge and WithShortcut | 0.75 day | `cloneElement` edge cases, non-forwarding child test |
| 5 Bar | 1 day | Subscription gate, live-registry tests |
| 6 Mode toggle | 0.5 day | Controlled/uncontrolled |
| 7 Polish and docs | 1 day | Two READMEs, e2e test, packaging checks |
| Total | 6 to 7 days | |

Assumptions: the owner picks a variant in one round; stages run in sequence; each stage includes implementer, reviewer and tester
passes, with one review round and some slack for a second; Q1 to Q7 are decided (Q4 adds a little generator and test work in stage 2, within the 1 day). Owner latency is not counted.
