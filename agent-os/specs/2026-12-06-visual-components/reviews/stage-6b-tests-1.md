# Stage 6b tests, round 1 (2026-12-12)

Result: DONE. All tests pass, no library bug found. Stage status set to `ready for manual QA`.

## Tests written

| File | Tests | Covers |
|---|---|---|
| `tests/react/mode/shortcut-mode-cycle.test.tsx` | 35 | renders in bar, inline, disabled and next to a bar; native `button type="button"`, `data-active-mode`, `data-size` md and `sm` (+ `ls-cycle--sm`), no `aria-pressed`; icon wrapper `aria-hidden` with the drawn icon following the mode; `null` for empty `modes` and hook-order safety; live label (`aria-live="polite"`, `aria-atomic`, visually hidden class) as the button text, `labels` with mode-id fallback, node labels, caller `aria-label` wins; click order bar, inline, disabled, bar; store written uncontrolled, not written controlled; `onChange` in both; parent state; `modes` subset/order, current mode outside `modes`, single mode; caller `onClick` runs first, `preventDefault` skips the cycle; brings the bar back from disabled; custom `icons` per mode with fallback to the drawn icon; native button keyboard contract (no tabindex/role, Enter/Space not prevented, mod+s still fires); StrictMode (one onChange); unmount; storage throwing on set; ref, className, rest props, `type` cannot be overridden, library data attributes win |
| `tests/react/mode/shortcut-mode-select.test.tsx` | 23 | native `select`, one option per mode in order and de-duplicated, option text from `labels` or the mode id; value follows the store and `registry.setMode`; change writes the store only when uncontrolled; `onChange` gets the mode not the event; controlled; parent state; foreign DOM value ignored (`isHintMode` guard); same-mode change still calls `onChange`; brings the bar back; type-level `@ts-expect-error` for native `size`, `value`, `defaultValue`; `null` for empty `modes`; StrictMode; unmount; focused select counts as an input (shortcut fires only with `enableInInputs`); ref, className, aria-label, id, name, disabled, library attributes win |
| `tests/react/mode/mode-icons.test.tsx` | 10 | no DOM (`renderToStaticMarkup`): one shape per mode keyed by `HINT_MODES`, three different shapes, disabled = keyboard + one diagonal, inline shares no path with the keyboard, each svg `aria-hidden`, `focusable="false"`, `currentColor`, `fill="none"`, 16 view box, `data-icon`; no width/height/stroke-width/style/hex color attribute |
| `tests/react/mode/mode-barrel.test.ts` | 2 | new exports present; `useModeControl`, `ModeIcon`, `ICON_SHAPES`, `ICON_VIEW_BOX`, the default constants absent from the barrel |
| `tests/react/mode/shortcut-mode-cycle-select-ssr.test.tsx` | 4 | no `window`/`document`; default mode on the server with another stored (no storage read); no provider; empty `modes` gives `""`; child process whose `document`, `window`, `localStorage`, `navigator` getters throw |
| `tests/react/mode/shortcut-mode-cycle-select-hydration.test.tsx` | 3 | stored inline, disabled and bar hydrate with no recoverable error; stored mode and icon show after hydration in both controls |
| `tests/react/mode/mode-controls-sync.test.tsx` | 6 | toggle, cycle and select mounted together: same start; a change from each one, and from the registry itself, shows in the other two; full cycle walk keeps the three in step |
| `tests/styles/cycle-select-css.test.ts` | 21 | built sheet carries every new rule; every selector `:where` with pseudo-elements outside; no `!important`; cycle tokens, `position: relative` anchor, sm box, icon size/stroke from variables, select tray look and native arrow kept; `.ls-visually-hidden` is the exact clip pattern and no rule uses `display: none` or `visibility: hidden`; disabled look through `--ls-cycle-disabled-fg` on `[data-active-mode="disabled"]` (color and border), after the hover rule, and the only mode-colored rule; hover rules only inside `@media (hover: hover)`; coarse, forced-colors, prefers-contrast (disabled cycle excluded) blocks; media after base rules; every `var(--ls-*)` exists in `buildTheme()`; no literal color |

Changed (stale after 6b):
- `tests/styles/toggle-css.test.ts`: the built-sheet count now matches every selector family of the file (toggle, cycle, select, icon, visually hidden); the "no `position: absolute`" assertion now requires `.ls-visually-hidden` to be the only absolute rule and no toggle rule to set `position`; the literal-length test now lists the exact allowed set (three 2px focus rings, two 1px clip declarations) with the selector for each.
- `tests/styles/contrast.test.ts`: the row "cycle disabled color on toggle tray" (min 3:1) already existed and passes; added a pinned block "cycle disabled color" asserting 4.24 light and 5.54 dark (`toBeCloseTo(.., 2)`) and at least 3:1.

## Runs

- `bun test tests/react/mode tests/styles`: all pass (new files 35, 23, 10, 2, 4, 3, 6, 21).
- `bun test` (whole suite): 1469 pass, 0 fail, 77 files (was 1360 + 3 fail at code review).
- `bun run typecheck`: pass. `bun run lint`: pass. `prettier --check tests`: pass.
- No library file touched.

## Findings

1. minor, test limitation: happy-dom does not turn Enter/Space into a click, so real keyboard activation is not provable in-process. The tests assert the native contract; real keys go to manual step 5.
2. minor, test limitation: the live-region announcement, the accessible name as computed by a browser and the visual look cannot be proven in happy-dom. Manual steps 3, 4 and 7, and the owner-only list.
3. minor, note (not a bug): a focused `<select>` counts as an input in the core (`isTextLikeControl`), so a registered shortcut without `enableInInputs` does not fire while the select has focus. This is the existing core rule; the select test pins it. Worth one line in the README of stage 7.
4. minor, not covered: two providers sharing one storage do not sync live in-process (separate stores); the 6a toggle test does not cover it either, so it was not added. Same-registry sync is covered.
5. minor (carried from the code review): the toggle option hover is not yet inside `@media (hover: hover)`; the CSS test pins the current state, and stage 7 has the task to wrap it.

No blocking findings.

## Manual check steps

Setup (scratch app OUTSIDE the repo, packed package):

1. In the repo: `bun run build` then `bun pm pack` (or `npm pack`); note the `lanzate-shortcuts-<version>.tgz` path.
2. Make a new folder outside the repo, for example `C:\Users\user\scratch\ls-6b-check`, with a Vite React TS app (`bun create vite . --template react-ts`), then `bun add <path to the .tgz>`. Do not start a dev server inside the repo.
3. In `main.tsx` import `lanzate-shortcuts/styles.css` (or `theme.css` plus `styles.css`, as the README says). Render, inside `<ShortcutProvider>`:
   `<ShortcutBar label="Keys" />`, a `<WithShortcut keys="mod+s" label="Save"><button>Save</button></WithShortcut>` with `useShortcut("mod+s", ...)`,
   `<ShortcutModeToggle aria-label="Hint mode" labels={{bar:"Bar",inline:"Inline",disabled:"Off"}} />`,
   `<ShortcutModeCycle labels={{bar:"Hints in bar",inline:"Hints inline",disabled:"Hints off"}} />`,
   a second `<ShortcutModeCycle size="sm" />`,
   `<ShortcutModeSelect aria-label="Hint mode" labels={{bar:"Bar",inline:"Inline",disabled:"Off"}} />`,
   and a third cycle with `icons={{ inline: <svg ...your own svg... /> }}`. Add a text input.
4. Run the scratch app's dev server (`bun run dev`) from the scratch folder only.

Checks (coordinator in Chrome, with the owner watching):

1. Sync and persistence: click the cycle, use the select, click a toggle option. After each, all three controls show the same mode. Reload: the mode persists (brief first paint in Bar is the SSR-safe default). Local Storage key `lanzate-shortcuts:hint-mode` holds it.
2. Cycle order and icons: click the cycle three times from Bar. Order is Bar (keyboard), Inline (eye), Disabled (struck-through keyboard), Bar. In Disabled the icon and the border turn the destructive red/coral; the other modes use the normal text color. Check light and dark (toggle `prefers-color-scheme` in DevTools, Rendering tab) and hover in Disabled: the border stays red.
3. Name and live region: Elements panel, the cycle button: `type="button"`, no `aria-pressed`; child `span[data-slot="mode-cycle-label"]` has `aria-live="polite"` and the label text; the Accessibility tab shows the button named "Hints in bar" and so on. The label must not be visible on screen. Add `aria-label="Hint mode"` to one cycle: its name becomes "Hint mode".
4. Compare with the owner's app header icons: size (16px md, 14px sm), stroke weight (2px), rounding, border, radius 4px and the red in disabled, side by side. The three icons are original; note any difference in feel for stage 7.
5. Keyboard: Tab reaches the cycle and the select (one stop each); the 2px focus ring is visible on both, light and dark. On the cycle, Enter and Space advance one mode each. On the select, arrow keys change the option and the other two controls follow. Press Cmd/Ctrl+S with focus on the cycle: the Save shortcut still fires. With focus on the select it does not (a select is treated as an input, finding 3).
6. Modes: Disabled hides the bar and inline hints, and the toggle, cycle and select stay visible; choosing Bar from any of them brings the hints back.
7. Custom icons: the third cycle shows your own svg in Inline and the drawn icons in Bar and Disabled.
8. Small size: the `sm` cycle has the smaller icon and hugs it (no minimum box).
9. Typing in the input: type text, nothing in the three controls reacts.
10. DevTools emulation: Rendering tab `forced-colors: active` (system colors, no invisible border), `prefers-contrast: more` (borders in full text color, the disabled cycle keeps red), device toolbar touch (`pointer: coarse`): cycle and select become 44px tall (2.75rem), cycle 44px wide; with `hover: none` the hover border does not stick.

Only the owner can do:

- NVDA (Windows) and VoiceOver (Mac/iOS): after each cycle click, the new name ("Hints inline" etc.) is announced once; no extra announcement on page load or when another control changes the mode (code review finding 3, the live region lives inside the button). Record the result for stage 7.
- Touch on a real phone: the 44px targets, no sticky hover after a tap, the native select picker.
- A real Mac keyboard: `Cmd+S` still fires with focus on the cycle; the focus ring in Safari.
- A non-US layout and IME composition in the input next to the controls: the controls do not interfere.

## Files touched

- tests/react/mode/shortcut-mode-cycle.test.tsx (new)
- tests/react/mode/shortcut-mode-select.test.tsx (new)
- tests/react/mode/mode-icons.test.tsx (new)
- tests/react/mode/mode-barrel.test.ts (new)
- tests/react/mode/shortcut-mode-cycle-select-ssr.test.tsx (new)
- tests/react/mode/shortcut-mode-cycle-select-hydration.test.tsx (new)
- tests/react/mode/mode-controls-sync.test.tsx (new)
- tests/styles/cycle-select-css.test.ts (new)
- tests/styles/toggle-css.test.ts (3 stale tests fixed)
- tests/styles/contrast.test.ts (pinned cycle disabled ratios)
- agent-os/specs/2026-12-06-visual-components/tasks.md (stage 6b status)
- agent-os/specs/2026-12-06-visual-components/reviews/stage-6b-tests-1.md (new)
