# Stage 6b code review, round 1 (2026-12-12)

Result: DONE (minor findings only). Stage status set to `in tests`.

Verified: `bun run typecheck` and `bun run lint` clean. `bun test`: 1360 pass, 3 fail, all in `tests/styles/toggle-css.test.ts`
(stale tests for the tester: the "last style file / built sheet carries every toggle rule" case, the "6px mark" case that bans
`position: absolute` in the whole file, and "no literal length except the 2px focus ring").

## Findings

1. minor, `src/styles/toggle.css` (toggle option hover, `:where(.ls-toggle__option:hover:not([data-active]))`): not inside
   `@media (hover: hover)`, unlike the new cycle and select hover rules. Known, deferred to stage 7 (task added there).
2. minor, `src/styles/toggle.css` `.ls-visually-hidden`: `inline-size: 1px; block-size: 1px` are literal lengths. This is the
   standard clip pattern and is functional, not visual; the tester must allow it in the "no literal length" test.
3. minor, `src/react/mode/shortcut-mode-cycle.tsx`: the live region (`aria-live="polite"`) lives inside the button and its text
   also changes after hydration (default mode to stored mode) and when another control changes the mode. Some screen readers may
   announce those. Spec 4.6b already leaves live-region-in-button support to the NVDA and VoiceOver pass (stage 7); no change now.
4. minor, `src/react/mode/icons/constants/icon-shapes.ts`: the "dot as a zero-length segment" trick (`H4.51`) is a common SVG
   idiom, not a copy. See originality below. Nothing to change.

No blocking or important findings.

## Checks

- Cycle: one `button type="button"` (type after `...rest`, so a caller cannot override it), `data-slot`, `data-active-mode`,
  `data-size`, icon in an `aria-hidden` span, visually hidden `aria-live="polite" aria-atomic` label from `labels[mode] ?? mode`
  as the name, caller `aria-label` wins (rest props), `forwardRef`, no `aria-pressed`. Caller `onClick` first, `preventDefault`
  skips `next()` (accepted). Hook runs before the early `return null`. Order, controlled/uncontrolled store rules and
  `onChange` come from the 6a hook (`next()` and `select()`), not duplicated. Renders in `disabled`.
- Select: native `select`, options from the resolved `modes`, text `labels ?? id`, `isHintMode` in the handler, `size`,
  `value`, `defaultValue`, `onChange` omitted from the props, `forwardRef`, null for empty `modes`, hook before the early return.
  Sync with the toggle goes through the store via the hook.
- SSR: no `window`/`document` in the new files; first render uses the hook's default mode (same as the toggle).
- Originality: the three icons are plain geometry (rounded rect with arc corners, two rows of dots at x 4.5/8/11.5, a space bar
  `M5.5 10.5H10.5`; an almond built from two quadratic curves plus a pupil written as two arcs; a diagonal `M2 14L14 2`). They
  differ from lucide's keyboard (rect 20x16 on a 24 grid, dots, long bar), eye (cubic-curve outline plus circle) and keyboard-off
  (broken body with a diagonal from the top left). No copy found. The grid is 16, not 24.
- Icon: `aria-hidden`, `focusable="false"`, `currentColor`, size/stroke from CSS. `ModeIcon`, `ICON_SHAPES`, `ICON_VIEW_BOX` and
  `ModeIconProps` are not in the barrel.
- CSS: every selector is `:where(...)` (no pseudo-element inside `:where`); only `--ls-*` variables for visual values (system
  colors `Canvas`, `ButtonText`, `ButtonBorder` as in the toggle); no `!important`. `--ls-cycle-size`, `--ls-cycle-radius`,
  `--ls-cycle-disabled-fg`, `--ls-icon-*` exist in `tokens.json`. Hover rules are in `@media (hover: hover)`. The disabled rule
  comes after the hover rule with equal specificity, so the destructive border wins over hover; focus uses `outline`, so it is
  unaffected. `prefers-contrast: more` excludes `[data-active-mode="disabled"]` so the signal stays. `forced-colors` overrides to
  system colors (the UA forces them anyway); the struck-through icon and the label keep the signal. `pointer: coarse` enlarges the
  cycle and select. Nothing is painted over the icon. `.ls-visually-hidden` is the clip pattern, not `display: none`, so the name
  stays in the accessibility tree; its `position: absolute` is anchored by `.ls-cycle { position: relative }`.
- Contrast `--ls-cycle-disabled-fg` on `--ls-toggle-bg` (computed with `tests/helpers/oklch.ts`): 4.24:1 light, 5.54:1 dark,
  against the spec 7 minimum of 3:1. The row "cycle disabled color on toggle tray" already exists in `contrast.test.ts` and passes.
  No exception needed.
- Privacy: no hits in `src/react/mode` or `toggle.css` (no Lanzate code, routes, names, prices or data).
- Files: types and constants apart, one concept per file, kebab-case, logic files hold only functions. The split of
  `mode-control-defaults.ts` into `default-control-modes.ts`, `default-toggle-size.ts`, `default-cycle-size.ts` follows the rule;
  no stale import remains (grep clean).

## Public API (all additive, 0.x)

- New exports: `ShortcutModeCycle`, `ShortcutModeSelect`, types `ShortcutModeCycleProps`, `ShortcutModeSelectProps`,
  `ShortcutModeIcons`.
- New `data-slot`: `mode-cycle`, `mode-cycle-icon`, `mode-cycle-label`, `mode-select`; `data-active-mode`, `data-size` on the
  cycle, `data-active-mode` on the select; `data-icon` on the svg.
- New `ls-*` classes: `ls-cycle`, `ls-cycle--sm`, `ls-cycle__icon`, `ls-cycle__label`, `ls-select`, `ls-mode-icon`,
  `ls-visually-hidden`.
- No new CSS variables (all existed from stage 2). No breaking change. CHANGELOG.md does not exist yet.

## Documentation updated

`tasks.md` (6b status `in tests`; hover wrap task added to stage 7), `spec.md` ("What changed during implementation", stage 6b
block, and the file tree line for the defaults constants). `plan.md` not touched: the stage closes nothing cited there.

## Questions for the owner

None.

## Files touched (by the review)

- agent-os/specs/2026-12-06-visual-components/reviews/stage-6b-code-review-1.md
- agent-os/specs/2026-12-06-visual-components/tasks.md
- agent-os/specs/2026-12-06-visual-components/spec.md
