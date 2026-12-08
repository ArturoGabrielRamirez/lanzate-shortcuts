# Stage 4b code review, round 1 (2026-12-08)

Branch `feature/shortcut-tooltip`, uncommitted. Result: **WITH REMARKS** (one blocking finding).

Verified: `bun run typecheck`, `bun run lint`, `bun test` (1030 pass, 0 fail) and `bun run build` (tokens, styles, DTS) are green; the SD5 build prints no warning. No tests exist yet for the tooltip (the tester stage writes them).

## Findings

1. **blocking** `tokens/tokens.json` (`tooltip.offset`, value `"0"`), used at `src/styles/tooltip.css:49,53,61`. The theme emits `--ls-tooltip-offset: 0`. A bare number cannot be added to a length in `calc()`, so `calc(100% + 0)` and `calc(0 + 10px)` are invalid at computed-value time. Result with defaults: `inset-block-end/start` falls back to `auto` (the bubble is not placed above or below the element) and the hover bridge `block-size` becomes `auto` (zero height, so the WCAG 1.4.13 "hoverable" gap is not covered). Proposal: set the token to `0px` (spec 3.3 says `0`; I updated the note), rebuild the theme. Anyone who sets `--ls-tooltip-offset: 0` themselves hits the same bug, so document "needs a unit" in the stage 7 variable reference. The tester should assert the token carries a unit.
2. **minor** `src/react/tooltip/add-tooltip-aria.ts:5` duplicates `appendId` from `src/react/hint/add-shortcut-aria.ts:5` (identical body). Proposal: move it to `src/react/shared/append-id.ts` (next to `join-class-names.ts`) and import it in both. Not blocking.
3. Implementer finding on RTL centering: **accepted**. Physical `left: 50%` plus `translate: -50% 0` is centered in LTR and RTL. The spec's `inset-inline-start: 50%` was wrong: in RTL it anchors the right edge at 50% and the physical translate then moves it half a width further left (off-center). The logical alternative (`inset-inline: 0; margin-inline: auto; inline-size: max-content`) works but does not combine with the `translate` the enter animation needs. The arrow also uses `left: 50%` with `translate: -50% ...` (consistent) and the `@starting-style` translates keep the physical `-50%`. Spec 4.8 and "What changed during implementation" updated.
4. **minor** (spec deviation, accepted) the label-to-hint gap uses `margin-inline-start: var(--ls-tooltip-gap)` on `.ls-tooltip__hint` instead of an inner flex `gap`. Same visual result and no `display` on the content. Noted in the spec.
5. **minor** `src/react/tooltip/shortcut-tooltip.tsx:56` `ls-tooltip--sm` has no CSS rule (the `size` only scales the inner hint, as the spec says). It is harmless and a stable hook for users.

## Checks (all passed unless listed above)

- Correctness: `open = (hovered || focused) && !dismissed`; hover delay via ref timer, `0`/negative/non-finite is immediate; leave clears the timer; touch ignored on enter; focus gated by `:focus-visible` with a try/catch fallback to "yes"; blur ignores moves inside the wrapper; Escape listener on `document` only while open, no `preventDefault`; dismissal resets on next enter or focus. Held key, IME and layouts do not apply (no key handling beyond `Escape`).
- WCAG 1.4.13: dismissible (Escape), hoverable (content is a wrapper descendant, bridge pseudo-element; works once finding 1 is fixed), persistent.
- Tree is always rendered with `hidden`; `display` is only in the `transition` list and in the `[hidden]` guard, never set on `.ls-tooltip__content`; `aria-describedby` appended without duplicates; `aria-keyshortcuts` only when `keys` is set and the child has none; `key` and `ref` kept by `cloneElement`; text or Fragment children are left alone.
- Independence from hint modes: no `useHintMode`, no registry; `usePlatform` only.
- SSR and hydration: nothing reads `window` or `document` during render; `useId` and the closed state match server and first client render.
- Cleanup: timer cleared on unmount and the document listener removed.
- CSS: every selector in `:where()`, only `--ls-*` variables (plus `min(20rem, 90vw)`, `Canvas` and `1px` borders in forced-colors, the same pattern as earlier stages); arrow, bridge, animation, reduced-motion (opacity fade for everyone, movement only in `no-preference`), `forced-colors` and `prefers-contrast` as in 4.8.
- Tokens: 14 variables, values from the owner's app (coral, white, 4px, 12px/6px, 12px font, 10px arrow with 2px radius, z 150, offset 0) and the four proposals (`gap` 0.5rem, `key-border` white 60%, `travel` 0.25rem, `duration` 150ms) as in 3.3. `bg` equals `--ls-color-accent` in both schemes (dark `oklch(0.70 0.18 35)`), confirmed in `dist/theme.css`. White on coral (about 3.11:1 light, 2.88:1 dark) is the documented brand exception in spec 7 and 3.3; the contrast test must assert it (tester).
- Public API added (additive, `0.x`): `ShortcutTooltip`, types `ShortcutTooltipProps`, `ShortcutTooltipPlacement`; `useTooltipState` and `addTooltipAria` stay private. `data-slot` `tooltip`, `tooltip-content`, `tooltip-label`; `data-placement`, `data-state`, `data-size`; classes `ls-tooltip`, `ls-tooltip--sm`, `ls-tooltip__content`, `ls-tooltip__label`, `ls-tooltip__hint`; 14 `--ls-tooltip-*` variables. `STYLE_FILES` gains `tooltip` (last). No `CHANGELOG.md` exists yet.
- Conventions: types and constants in their own files, logic files hold only functions, English, no Next, no classes.
- Privacy: no hits for `lanzate` in the new files or the diff; the color and size values are design values only; demo data absent.

## Documentation updated

- `tasks.md`: checkboxes verified (all 8 ticked); Status stays `in review` because of finding 1.
- `spec.md`: 4.8 centering line corrected; new "Stage 4b (code review round 1)" block in "What changed during implementation" (centering, gap margin, the open `0px` item).
- `plan.md` has no tooltip entries to update.

## Questions for the user

None.

## Files touched

- `agent-os/specs/2026-12-06-visual-components/spec.md`
- `agent-os/specs/2026-12-06-visual-components/reviews/stage-4b-code-review-1.md`
