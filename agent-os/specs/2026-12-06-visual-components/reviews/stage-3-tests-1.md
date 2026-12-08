# Stage 3 tests, round 1 (2026-12-07)

Result: DONE. All tests pass, no library bug found. Stage status set to `ready for manual QA`.

## Tests written

- `tests/react/hint/shortcut-hint.test.tsx` (DOM, 49 cases incl. table cases): structure (`span > kbd > kbd`, `data-slot`, `ls-*`, no whitespace text nodes, no `aria-hidden`); `Ctrl`/`K` caps with an `aria-hidden` `+` on other, `⌘`/`K` with no separator on Mac, single key, four-part combo; **separator vs `formatShortcut` for 8 key strings on both platforms (review finding 3)**; navigator stubs (MacIntel, Win32), two providers, rerender with new keys, StrictMode; `label-and-keys` (label first, none, empty, plain text), `content="keys"` ignores a label; defaults, `size`, `variant`, all five `hideBelow` values; `className` order, rest props, library `data-*` win over rest props, object and callback ref; invalid keys (`""`, `"mod+"`, `"ctrl+ctrl"`) throw to an error boundary; renders in `bar`, `inline`, `disabled`, with no provider, and after switching to `disabled`; unmount cleanup and no `keydown` listener added.
- `tests/react/hint/shortcut-hint-ssr.test.tsx` (no DOM): no `document`/`window`; server prints `Ctrl`, never `⌘`, even for a Mac registry; no provider; data attributes and classes; invalid keys throw; a child process with `document`, `window`, `localStorage`, `navigator` throwing on read imports the react entry and renders.
- `tests/react/hint/shortcut-hint-hydration.test.tsx` (DOM): server `Ctrl+K` then Mac client `⌘K` with no recoverable error; non-Mac client keeps `Ctrl+K`; separator count stable. Split from the SSR file because Testing Library's `beforeAll` cannot be first imported inside a test (same split as `state-hooks-ssr` / `state-hooks-hydration`).
- `tests/styles/styles-css.test.ts` (in process, 19 pass + 1 todo): header; `STYLE_FILES` starts `base`, `hint`; files concatenated in list order; list equals the css files on disk; deterministic; **every selector of every rule (media blocks included) is one `:where(...)`**, with a self-test of the checker; every `var(--ls-*)` exists in `buildTheme()`; no hard-coded color outside forced-colors; no `!important`; `hideBelow` rules for `touch`, `sm`, `md`, `lg` (display none, widths, order after the hint rule), none for `never`; forced-colors and prefers-contrast blocks. `test.todo` for the generic `base.css` selector (review finding 1, not yet implemented, due with stage 4).
- `tests/dist/styles-css.test.ts`: `dist/styles.css` equals `buildStyles()`, `exports["./styles.css"]`, `npm pack --dry-run` lists `dist/styles.css` and `dist/theme.css`. Skips with a message without `dist/` or `npm` (checked: 15 skipped with `dist/` moved away, 0 fail).
- Helpers: `tests/helpers/css-rules.ts` (`readCssRules`, `splitSelectors`, `isWhereWrapped`, `readVarNames`) and `tests/helpers/types/css-rule.ts`. They will serve the later stages.

## Runs

- `bun test tests/react/hint`: 57 pass. `bun test tests/styles/styles-css.test.ts`: 19 pass, 1 todo.
- `bun test` (whole suite, `dist/` present): 888 pass, 1 todo, 0 fail, 48 files. No existing test edited.
- `bun run typecheck`, `bun run lint`, `bun run format:check`: clean.

## Findings

1. minor, `src/styles/base.css:2`. Review finding 1 is still open: the selector is `:where(.ls-hint, .ls-hint *)`, not the generic form. Covered by `test.todo` in `tests/styles/styles-css.test.ts`; turn it into a real assertion when the implementer changes it (stage 4). Not blocking.
2. minor, `tests/react/hint/shortcut-hint.test.tsx`. The "no keydown listener" case only spies `document.addEventListener`; it is a smoke check, not proof for `window`.

No blocking or important findings.

## Questions for the user

None.

## Manual check (scratch app outside the repo)

1. In the repo: `bun run build`, then `bun pm pack --destination <scratch>` (or `npm pack`). Do not use the repo as the app.
2. `bun create vite hint-scratch --template react-ts`, `cd hint-scratch`, `bun add <path to lanzate-shortcuts-0.0.0.tgz>`, `bun install`. (`private: true` does not block installing a tarball.)
3. In `src/main.tsx` add `import "lanzate-shortcuts/theme.css"; import "lanzate-shortcuts/styles.css";`. In `App.tsx` render `<ShortcutProvider><ShortcutHint keys="mod+k" /></ShortcutProvider>` plus `size="sm"`, `variant="outline"`, `content="label-and-keys" label="Search"` and `hideBelow="touch"` copies. Run `bun dev` (your own dev server).
4. Windows or Linux: see `Ctrl + K` with a `+` between key caps; no console hydration warning (also check a production build with SSR if available).
5. Real Mac keyboard: see `⌘` and `K` caps with no `+`; reload and confirm no flash of `Ctrl` that stays.
6. Light and dark: default is light whatever the OS is. Set `<html data-ls-color-scheme="dark">`, then `class="dark"`, then `data-ls-color-scheme="auto"` (follows the OS). Key caps stay readable in each.
7. Compare `sm` (smaller caps) and `outline` (transparent background, visible border) side by side with the default.
8. DevTools device mode (a phone preset, touch on): the `hideBelow="touch"` copy disappears, the default stays. Resize to 600 px with a `hideBelow="sm"` copy: it hides under 640 px.
9. Add `:root { --ls-key-radius: 999px }` in your own CSS (loaded before or after the library): the caps become round with no `!important`. Also set a plain `.ls-key { border-radius: 0 }` rule; it wins.
10. Windows high contrast mode (Settings, Contrast themes): caps use system colors and stay visible. In DevTools, emulate `prefers-contrast: more`: text and borders get darker.
11. Non-US layout (for example Spanish or German): the hint text is the same (it does not depend on `event.key`), only matching changes.
12. Screen reader (NVDA or VoiceOver): reading the hint gives "Ctrl K" or "Command K" without a spoken "plus" (the `+` is `aria-hidden`).
13. Pass `keys="mod+"` once: the app shows the React error (invalid keys throws), then remove it.
14. Mobile real device: with `hideBelow="touch"` the hint is not shown; without it the hint shows `Ctrl+K` on Android.

## Files touched

`tests/react/hint/shortcut-hint.test.tsx`, `tests/react/hint/shortcut-hint-ssr.test.tsx`, `tests/react/hint/shortcut-hint-hydration.test.tsx`, `tests/styles/styles-css.test.ts`, `tests/dist/styles-css.test.ts`, `tests/helpers/css-rules.ts`, `tests/helpers/types/css-rule.ts`, `agent-os/specs/2026-12-06-visual-components/tasks.md` (stage 3 status), `reviews/stage-3-tests-1.md`. No library file changed, no commit.
