# Stage 2 code review, round 1 (2026-12-07)

Result: DONE. No blocking or important findings. Stage status set to `in tests`.

Checked: `bun run typecheck`, `lint`, `format:check` green; `bun test` 792 pass (before `dist/`); `bun run build` and `check:package` green; `bun test tests/dist` 10 pass.

## Verified

- `dist/theme.css` block order: `:root`, `@media (prefers-color-scheme: dark) { [data-ls-color-scheme="auto"] }`, `.dark`, `[data-ls-color-scheme="dark"]`, `[data-ls-color-scheme="light"]`. `color-scheme` in each. No bare media block, no `:root:not`. Dark list built once and printed three times; the light attribute block restores only the themed variables.
- oklch strings untouched (`95.162% 0.0244 83.39 / 70%` kept), separator printed as `"\00b7"`.
- Every variant A variable exists in the theme with the same value, except the documented changes (white `toggle-active-fg`, light muted 0.54, stroke 2px). Extra variables (8) are the owner-decided ones.
- Contrast pairs cover spec section 7 (plus tray border as decorative); brand exception asserted at 3.11 and 2.88 with `toBeCloseTo(.., 2)`. Bar background composited over the surface.
- attw exclusion is justified (attw reports NoResolution on `./theme.css` without it). style-dictionary is only in devDependencies. `dist` not committed.
- `tests/dist/theme-css.test.ts` skips with a message when `dist/theme.css` or `npm` is missing; `tests/tokens` and `tests/styles` never read `dist/`.
- Functions only, English, no classes. No Lanzate source, internal names or data found (grep).

## Minor remarks (not blocking, optional)

1. `scripts/format-theme.ts` declares a private `type Scheme` inline; the repo rule puts types in `types/`. Same for `Pair` and `Block` inside the two test files (test-local). Move to `scripts/types/` if you want strict compliance.
2. `--ls-bar-label-fg`, `--ls-bar-key-fg` (translucent muted) and `--ls-badge-*` are not in the contrast list; spec section 7 does not list them either. Consider adding a badge text pair in stage 4.
3. Spec 3.3 says px (4px) while the tokens use rem; recorded in `spec.md` "What changed during implementation".

## Documentation updated

`tasks.md` stage 2 status, `spec.md` "What changed during implementation". `plan.md` and `CHANGELOG.md` untouched (no public JS API change; `lanzate-shortcuts/theme.css` export goes into the changelog when it exists).
