# Stage 6a code review, round 1 (2026-12-08)

Result: DONE. No blocking or important findings. Stage status set to `in tests`.

Checks run: `bun run typecheck` and `bun run lint` pass. `bun test`: 1264 pass, 1 fail (the known
`tests/styles/tooltip-css.test.ts:44` that asserts `bar` is the last style file; the tester updates it, `toggle` is now last).

## Verified

- Hook (`src/react/mode/use-mode-control.ts`): `useHintMode()` is called first and unconditionally; `modes` resolved with
  `isHintMode`, first occurrence kept, default `HINT_MODES`; `value ?? stored` (a controlled value outside `modes` is kept);
  `select` writes the store only when `value === undefined` and always calls `onChange`; `next` wraps, picks the first
  mode when the current one is outside `modes`, does nothing on empty `modes`, and re-selects the same mode with one mode.
  No effects or listeners. Not in the barrel (only `ShortcutModeToggle` and its props type were added).
- Component: renders in every mode (no `disabled` branch); `null` only for empty `modes`, after the hook (hook order safe);
  native `type="button"` buttons, `aria-pressed` boolean, `data-slot`, `data-option`, `data-active` (absent when inactive),
  `data-active-mode`, `data-size`; label falls back to the mode id; no built-in text; no roving tabindex, so Tab, Enter
  and Space are native. SSR: first render uses the server mode through `useSyncExternalStore`, nothing touches
  `window` in render.
- CSS: every selector is `:where(...)` with pseudo-elements outside; only `--ls-*` variables plus the system keywords in
  `forced-colors`; no `!important`; options square through `--ls-toggle-option-radius`; the 6px mark is an in-flow flex item
  (`::before`, `currentColor`, spaced by `gap`), so it never paints over text; focus ring 2px `--ls-color-focus`; `pointer: coarse`
  sets `min-block-size` from `--ls-toggle-touch-size`; `prefers-contrast: more` darkens borders and text. The bare `0`
  radius tokens are used only in `border-radius`.
- Tokens: six new dimension tokens, all `rem`; `STYLE_FILES` has `toggle` last (after `bar`).
- Contrast: white on `--ls-toggle-active-bg` computes to about 3.11:1 (light, oklch 0.68 0.18 35) and 2.88:1 (dark,
  0.70 0.18 35). This is the documented brand exception (spec 7), and `tests/styles/contrast.test.ts` already has the row
  "active toggle text on active toggle" at the known values. No new exception or test row is needed.
- Privacy: no hit (generic names, no Lanzate code or data).
- Public API: new export `ShortcutModeToggle` and type `ShortcutModeToggleProps`; new `ls-toggle`, `ls-toggle--sm`,
  `ls-toggle__option` classes; new `data-slot="mode-toggle"` and `mode-toggle-option`, `data-active-mode`, `data-option`,
  `data-active`, `data-size`; six new `--ls-toggle-*` variables. Not breaking (additive).

## Findings

1. minor, `src/react/mode/constants/mode-control-defaults.ts:6-7`: two constants in one file, one of them
   (`DEFAULT_TOGGLE_SIZE`) toggle-specific. AGENTS.md asks one file per concept. Proposal: split when 6b needs its own defaults;
   not blocking.
2. minor, `src/styles/toggle.css:41-44`: the `:hover` rule also applies on touch after a tap (sticky hover). Cosmetic;
   could be wrapped in `@media (hover: hover)` if the owner sees it on a phone.
3. minor (note for the tester), `src/styles/toggle.css:12`: the tray uses `--ls-toggle-radius` (0), while spec 4.8 said
   `--ls-radius`. Recorded in the spec; pending owner confirmation.
4. minor (note for the tester): `tests/styles/tooltip-css.test.ts:44` must assert the last style file is `toggle` (or
   check the relative order only).

## Questions for the user

- Tray radius: keep square (`--ls-toggle-radius` 0, variant A) or `--ls-radius` (4px)? Recommendation: keep 0 until the
  Chrome comparison, since changing it is only a token value.

## Documentation updated

- `spec.md` 3.3: added `--ls-toggle-radius` and the six new tokens with units; 4.8: tray radius text; "What changed during
  implementation": Stage 6a entry (tray radius, new tokens, mark spacing by `gap`, where `DEFAULT_TOGGLE_SIZE` lives).
- `tasks.md`: checkboxes verified, `Status: in tests`.
- `plan.md` and `CHANGELOG.md`: no change needed (no decision or open question closed).

## Files touched

`agent-os/specs/2026-12-06-visual-components/reviews/stage-6a-code-review-1.md`,
`agent-os/specs/2026-12-06-visual-components/spec.md`, `agent-os/specs/2026-12-06-visual-components/tasks.md`.
