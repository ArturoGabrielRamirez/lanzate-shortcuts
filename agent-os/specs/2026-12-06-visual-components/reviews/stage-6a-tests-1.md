# Stage 6a tests, round 1 (2026-12-08)

Result: DONE. All tests pass, no library bug found. Stage status set to `ready for manual QA`.

## Tests written

| File | Tests | Covers |
|---|---|---|
| `tests/react/mode/use-mode-control.test.tsx` | 29 | modes resolution (default, order, unknown ids, duplicates, empty, frozen input); current mode (stored, follows store, controlled wins, outside `modes` kept, `value` undefined back to uncontrolled); `select` (uncontrolled writes the store, controlled does not, `onChange` in both, without `onChange`, same mode); `next` (advance, wrap, custom order, current outside `modes` goes to first, one mode, empty `modes` does nothing, controlled); StrictMode; hook order when `value` flips; hook not in the barrel; unmount. Uses `tests/helpers/mode-control-probe.tsx` (+ `types/mode-control-probe-props.ts`) |
| `tests/react/mode/shortcut-mode-toggle.test.tsx` | 38 | renders in bar, inline, disabled and next to a bar; group, native `type="button"` options, library order; `aria-pressed` strings, `data-active` only on the active one, `data-active-mode`, `data-option`, `data-size` and `ls-toggle--sm`; `modes` subset and duplicates; `null` for empty `modes` and hook-order safety when it changes; labels and mode-id fallback, no built-in text, node labels; click (uncontrolled writes store, same option, `onChange`, controlled does not write, parent state, value outside `modes`, two toggles in sync, brings the bar back from disabled); native button semantics (no tabindex or role override, focus); Enter/Space not prevented; registered shortcut not captured; persisted mode survives remount; storage that throws on set; StrictMode; unmount; ref, className, rest props, library attributes win |
| `tests/react/mode/shortcut-mode-toggle-ssr.test.tsx` | 4 | no `window`/`document`; default mode active on the server even with another stored (no storage read); no provider; empty `modes` gives `""`; child process whose `document`, `window`, `localStorage`, `navigator` getters throw |
| `tests/react/mode/shortcut-mode-toggle-hydration.test.tsx` | 3 | stored inline, disabled and bar hydrate with no recoverable error; stored mode shows after hydration |
| `tests/styles/toggle-css.test.ts` | 20 | registration (last file, after bar, built sheet carries every rule), all selectors `:where`-wrapped with `::before` outside, no `!important`/animation; tray, option, sm, active and 6px `::before` mark declarations; square options through `--ls-toggle-option-radius`; hover, focus ring; `pointer: coarse`, `forced-colors` (system keywords only), `prefers-contrast: more`; media after base rules; every `var(--ls-*)` exists in `buildTheme()`; every `--ls-toggle-*` token is read; no literal color; no literal length except the 2px ring; sizing from variables |
| `tests/tokens/toggle-tokens.test.ts` | 4 | build logs no warning; six new tokens carry `rem` in light and dark and are emitted; radius tokens stay bare `0`, mark 0.375rem; active colors |

Changed: `tests/styles/tooltip-css.test.ts` (stale `STYLE_FILES.at(-1) === "bar"`): now asserts `tooltip < bar < toggle` in the list and `.ls-bar` before `.ls-toggle` in the built sheet.
Kept: the bare-0 radius assertion in `tests/tokens/build-theme.test.ts`.

Contrast: `tests/styles/contrast.test.ts` row "active toggle text on active toggle" passes and pins the brand exception ratios (`exception: { light: 3.11, dark: 2.88 }` with `toBeCloseTo(.., 2)`). No change needed. The tray rows (muted and text on toggle tray) pass at 4.5:1.

## Runs

- `bun test tests/react/mode`: 74 pass, 0 fail.
- `bun test tests/styles/toggle-css.test.ts`: 20 pass.
- `bun test` (whole suite): 1363 pass, 0 fail, 69 files (was 1264 + 1 fail).
- `bun run typecheck`: pass. `bun run lint`: pass.
- Files formatted with prettier.

## Findings

1. minor, test limitation: happy-dom does not turn Enter or Space on a button into a click, so real keyboard activation is not
   provable in-process. The test asserts the native contract instead (`<button type="button">`, no tabindex, no key handler,
   keydown not prevented, click works). Real keys go to the manual check, step 6.
2. minor (carried from code review, no action): `:hover` stays after a tap on touch (sticky hover); tray radius question (0 vs 4px).
   Both for the Chrome comparison and the owner.

No blocking findings. No library file touched.

## Manual check steps

Setup (scratch app outside the repo, using the packed package; do not start a dev server in the repo):

1. In the repo: `bun run build`, then `bun pm pack` (creates `lanzate-shortcuts-0.0.0.tgz`). Move the tarball out of the repo.
2. Create a scratch Vite React TS app in a temp folder outside the repo (`bun create vite scratch --template react-ts`),
   `bun add <path-to>/lanzate-shortcuts-0.0.0.tgz`, `bun install`.
3. In `main.tsx` import `lanzate-shortcuts/theme.css` and `lanzate-shortcuts/styles.css`. In `App.tsx` wrap in
   `ShortcutProvider` and render: `ShortcutModeToggle` with `aria-label="Hint mode"` and `labels={{ bar: "Bar", inline: "Inline", disabled: "Off" }}`;
   a second one with `size="sm"` and no labels; `ShortcutBar label="Quick keys"`; a `WithShortcut`/button with a `mod+s` shortcut labeled "Save"; and
   a `<input>`. Run `bun run dev` in the scratch folder (the coordinator's Chrome opens it).

Checks (coordinator in Chrome with the owner; compare with the owner's app):

1. Look, light: tray is muted with a 1px border, 4px padding and gap, square options (no rounding anywhere on the tray or
   options), uppercase text with letter spacing. The active option is coral with white text and a 6px square mark before
   the label. The mark never overlaps the text. Option widths do not jump when switching (transparent border).
2. Look, dark: toggle the dark scheme (`.dark` class or system, per `theme.css`). Same shape, darker tray, coral active option.
   Note the white on coral contrast is the documented exception (3.11 light / 2.88 dark).
3. Size: the `sm` toggle has smaller padding than the default one. Compare with the owner's toggle for tray radius
   (square vs 4px, the open question in the code review) and hover.
4. Modes: click Bar, Inline, Disabled. Bar mode shows the bar with "Save"; Inline shows hints on the button; Disabled hides both
   and the toggle stays visible. Click Bar from Disabled and the hints come back. Both toggles stay in sync.
5. Persistence: choose Inline, reload the page: Inline is still active (a brief first paint in Bar before it switches is
   expected, it is the SSR-safe default). Open DevTools, Application, Local Storage: key `lanzate-shortcuts:hint-mode` holds the mode.
6. Keyboard: Tab to the toggle (each option is a stop), look at the 2px focus ring (visible on light and dark). Press Enter and Space
   on a focused option: it activates and `aria-pressed` flips (Elements panel). Arrow keys do nothing (no roving tabindex, by design).
   Press Cmd/Ctrl+S with focus on an option: the Save shortcut still fires.
7. Typing in the input: type text, nothing in the toggle reacts.
8. Accessibility tree (Chrome DevTools, Accessibility tab): the root is a group named "Hint mode"; each option is a toggle button with
   pressed true/false and its label ("Bar", or "bar" when no labels).
9. Print or emulate in DevTools (Rendering tab): `forced-colors: active` shows system colors, the active option uses Highlight;
   `prefers-contrast: more` darkens borders and text; emulate `pointer: coarse` (device toolbar, touch) and options become 44px tall (2.75rem).
10. Override check: add a class with `border-radius: 8px` on the toggle option through `className` on the root plus a CSS rule on
    `.mine .ls-toggle__option`; it wins with no `!important` (zero specificity).

Only the owner can do:

- Touch on a real phone: tap targets feel at least 44px, no sticky hover after tapping an inactive option (finding 2).
- Screen readers (NVDA or JAWS on Windows, VoiceOver on Mac and iOS, TalkBack): the group name is read, each option is announced
  as a toggle button, pressed or not pressed, and the change is announced after activation.
- A real Mac keyboard: `Cmd+S` still fires the shortcut with focus on an option; focus ring in Safari.
- A non-US layout (for example Spanish or German) and IME composition in the input next to the toggle: the toggle does not interfere.
