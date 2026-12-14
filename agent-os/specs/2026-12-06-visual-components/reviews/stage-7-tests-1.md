# Stage 7 tests, round 1

Result: DONE. No library bug found.

## Tests written

- `tests/dist/react-exports.test.ts` (new): the ESM and CJS react bundles export the eight components (`ShortcutHint`,
  `ShortcutBadge`, `WithShortcut`, `ShortcutTooltip`, `ShortcutBar`, `ShortcutModeToggle`, `ShortcutModeCycle`,
  `ShortcutModeSelect`), do not export `useModeControl`, `useTooltipState` or `ModeIcon`, and both bundles expose the
  same runtime names. No DOM. Skipped with a visible message when `dist/` is missing.
- `tests/dist/styles-css-order.test.ts` (new): `dist/styles.css` contains the whole text of every `STYLE_FILES` entry,
  and in the same order as the list.
- `tests/helpers/constants/visual-component-names.ts` (new): the public and private name lists.
- `tests/react/visual-components-e2e.test.tsx` (new): provider, `useShortcut`, `WithShortcut`, `ShortcutTooltip`,
  `ShortcutBar` and the toggle, cycle and select together. For each of `bar`, `inline`, `disabled`: bar and inline hint
  follow the mode; the three controls always render and show the mode; tooltip opens on focus, closes on Escape, opens
  on hover and closes on leave; a shortcut fires with focus on a button and on the cycle. Plus: each control changes
  the mode and the view, the other two controls and the persisted store; a full cycle walk; the tooltip and focus
  survive a mode change; the shortcut keeps firing through every change.
- `tests/styles/toggle-css.test.ts` (fixed): the toggle hover rule is looked up inside `@media (hover: hover)` and is
  asserted to be absent at the top level.
- Packaging `exports` for `./theme.css` and `./styles.css`: already covered by `theme-css` and `styles-css` dist tests,
  not duplicated.

## Runs

- `bun run test:dist` (builds first): 27 pass, 0 fail, 5 files (none skipped).
- `bun test`: 1503 pass, 0 fail, 80 files.
- `bun test tests/styles/contrast.test.ts`: 36 pass, both schemes, final tokens, no value changes.
- `bun run typecheck`, `bun run lint`, `bun run format:check`: clean.

## Findings

None. Note: happy-dom cannot tell mouse focus from keyboard focus (`:focus-visible` is always true), a known limit
already documented in the tooltip tests; the owner checks it in a real browser.

## Manual checks (owner)

Pending items of stages 3 to 6b are tracked in the owner's local `agent-os/manual-checks-pending.md` (gitignored; do
them in the same session, not copied here).

1. Screen reader (NVDA or VoiceOver) over a page with the three modes: in `inline`, a wrapped button announces its
   shortcut once, not twice in a bothersome way; in `bar` the bar is read as a named group and is not noisy; in
   `disabled` nothing extra is read.
2. Badge: focus an element with `appearance="badge"`; the reader says the full combination ("Ctrl + K"), not only "K".
3. Cycle button: click it three times; the reader announces the new mode name after each click. Select: open it and
   confirm every option is read with its label.
4. Toggle on a touch device (or devtools touch emulation): tapping an option leaves no sticky hover look; on a mouse
   the inactive options still highlight on hover.
5. Windows high contrast (forced colors) and `prefers-contrast: more` in devtools: hints, bar, toggle, cycle, select
   and tooltip stay legible, the active option and the focus ring are visible.
6. Mac: key forms show the command sign and the shortcut fires with Cmd.
7. Tooltip in a real browser: Tab to a button opens it; clicking with the mouse does not open it by focus; Escape
   closes it in each of the three modes.
8. Non-US layout and IME input, and anything else on the pending list.
