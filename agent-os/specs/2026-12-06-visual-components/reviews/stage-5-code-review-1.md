# Stage 5 code review, round 1 (2026-12-08)

Result: WITH REMARKS. Stage stays `in review`.

Checks run: `bun run typecheck` green, `bun run lint` green, `bun run build:css` green (no Style Dictionary warnings),
`bun test`: 1144 pass, 1 fail (`tests/styles/tooltip-css.test.ts:41`, expects `STYLE_FILES.at(-1)` to be `tooltip`; now `bar`,
the order `... tooltip, bar` is what spec 4.8 wants, so the tester fixes the test).

## What is right

- Mode gate: `ShortcutBar` calls `useHintMode()` only, returns `null` unless `bar`; `ShortcutBarContent` (private, not exported)
  holds `useShortcuts()`. No registry subscription outside bar mode. Hooks run before the early return in both components.
- Empty selection returns `null` from the content component (root rendered there). Server snapshot is `EMPTY_SHORTCUTS`, so the
  hydration render is `null`; the mode hydrates in the effect of `useHintMode`.
- Labels only through `registry.getLabel` (so `resolveLabel` does i18n); unlabeled entries dropped; `scopes` filter after the
  registry order; `entry.id` as key; `keys={entry.keys}` string.
- `aria-labelledby`: caller value wins; the heading id (`useId`) is used only if there is a heading and no caller `aria-label`.
  `role="group"` and `data-*` come after `{...rest}`, so a caller cannot break them. `hideBelow` default `touch`.
- No listeners, no timers, no manual subscriptions: nothing to leak. SSR: nothing touches `window` or storage.
- CSS: every selector in `:where()`, pseudo-elements outside (`:where(...)::before`), only `--ls-*` for visual values, no `!important`,
  no rule for `static`, centering by layout (no translate), logical properties and RTL-safe, forced-colors and prefers-contrast
  blocks, no animation. The stacked separator sits in the item margin, so it does not paint over text or key borders. Every
  `var(--ls-*)` used exists in `dist/theme.css`. Dimensions in `rem`/`em`; `--ls-bar-label-opacity` and `--ls-bar-z` are numbers.
- Types and constants are in `types/` and `constants/`; barrel exports only `ShortcutBar`, `ShortcutBarProps`,
  `ShortcutBarPosition`, `ShortcutBarLayout`. Privacy grep clean (one wording note, finding 3).

## Public API added

- Exports: `ShortcutBar`, types `ShortcutBarProps`, `ShortcutBarPosition`, `ShortcutBarLayout`. No breaking change.
- `data-slot`: `bar`, `bar-label`, `bar-list`, `bar-item`, `bar-entry-label`. Root attributes: `data-position`, `data-layout`,
  `data-size`, `data-hide-below`.
- Classes: `ls-bar`, `ls-bar--<position>` (emitted, no CSS rule uses it; the rules key on `data-position`), `ls-bar--stacked`,
  `ls-bar--sm`, `ls-bar__label`, `ls-bar__list`, `ls-bar__item`, `ls-bar__entry-label`, `ls-bar__hint`.
- CSS variables: 10 new (`--ls-font-sans` and 9 `--ls-bar-*`, listed in spec 3.3).

## Findings

1. **important** `src/styles/bar.css:56,158` and `tokens/tokens.json` (`bar.label-fg`, `bar.key-fg`, `bar.label-opacity`,
   `bar.separator-color`): the bar heading (muted at 60% alpha), the stacked key caps (50%) and the stacked entry labels
   (opacity 0.35) are far below the 4.5:1 that spec section 7 requires for text. `tests/styles/contrast.test.ts` only checks
   `--ls-color-muted` and `--ls-bar-fg` on the bar, so these are not caught. Propose: the owner decides (question 1); then either
   raise the values or add the documented exception to spec 7 and a contrast test row asserting the known ratio.
2. **minor** `src/styles/bar.css:93-95,135-143`: `size="sm"` does nothing to the key caps in `layout="stacked"` (fixed
   `--ls-bar-key-height`), and in `sm` the inline entry label is `--ls-font-size-md` (smaller than the md bar). Accepted and noted in
   spec "What changed"; the README (stage 7) should say it.
3. **minor** `src/styles/bar.css:134`: comment says "as in the header look", a reference to the owner's app. Reword to
   "dimmed key caps, 16px tall" to keep the repo free of app references.
4. **minor** `src/styles/bar.css:13,59,64` and others: `1px`, `font-weight: 500/400` are literal. `hint.css` and `tooltip.css` do
   the same for `1px` borders, so it is consistent; a `--ls-bar-border-width` is not worth it now. No action unless the owner wants it.
5. **minor** `src/styles/bar.css:111-113`: when the list wraps, the first item of each new row keeps the stacked
   `margin-inline-start` and its separator hangs at the row start. Cosmetic, only on narrow widths; note for the manual QA.
6. **minor** `src/styles/bar.css:25-47`: `bottom-start` and `bottom-end` keep `max-inline-size: 100%` plus the offset, so a very wide
   bar can overflow the viewport by the offset. Cosmetic; note for manual QA.
7. **minor** `tests/styles/tooltip-css.test.ts:41`: failing assertion (tooltip no longer last). Tester fixes it; no library change.

## Spec fidelity

All of 4.5 is implemented (mode gate, split, null on empty, markup, accessible name, no `aria-live`, positions, `layout`). The
differences (root rendered in the content component, `size` behavior, stacked look, token set) are recorded in `spec.md`
"What changed during implementation". No path left unupdated: `STYLE_FILES` has `bar` after `tooltip`; the barrel is updated; nothing
else reads a bar registry.

## Questions for the user

1. The dimmed bar colors (heading 60%, key caps 50%, stacked labels 35% opacity) come from the reference look but fail the
   4.5:1 text rule. Options: (a) keep them and document a brand exception in spec 7 and the README with a contrast test at the known
   ratios; (b) raise the alpha values until they pass; (c) keep the look for `stacked` only and use full `--ls-color-muted` in
   `inline`. Recommendation: (c), or (a) if the owner wants the exact look.

## Documentation updated

- `spec.md`: 3.3 Bar row (new tokens and units), "What changed during implementation" (stage 5 block, with the open contrast item).
- `tasks.md`: checkboxes verified, `Status: in review` kept (finding 1 open).
- `plan.md`: not touched (nothing cited changes). `CHANGELOG.md`: does not exist yet.

## Files touched by this review

`agent-os/specs/2026-12-06-visual-components/spec.md`, `agent-os/specs/2026-12-06-visual-components/reviews/stage-5-code-review-1.md`
