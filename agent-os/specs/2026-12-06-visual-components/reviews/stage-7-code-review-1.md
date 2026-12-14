# Stage 7 code review, round 1 (2026-12-12)

Result: DONE (no blocking or important findings left; the documentation errors found were fixed in place).

## Verified

- `bun run typecheck`, `bun run lint`, `bun test` (1503 pass), `bun run check:package`, `bun test tests/dist` (27 pass) and `bun run format:check` are green.
- Library change: only `src/styles/toggle.css` (hover rule in `@media (hover: hover)`, still `:where`, no `!important`). The other hover rules (cycle, select) were already wrapped.
- Both READMEs: all 22 code blocks of each were extracted and type-checked with `tsc` (paths to `dist/*.d.ts`, placeholders declared in a scratch file). They compile; the only errors were missing imports in the three intentionally import-less snippets (they continue an earlier block).
- Variables table: 111 variables in `:root` of `dist/theme.css`, 26 `--ls-tooltip-*`. Every row (name, light value, dark value or "same"/"igual") equals the built CSS in both languages, with no missing or extra rows.
- Contrast: `tests/styles/contrast.test.ts` passes (36 tests) and pins 2.22/1.91/1.56 (light) and 3.28/2.63/1.88 (dark). Independent recompute with `tests/helpers/oklch.ts`: tone normal 4.60 (light) and 7.19 (dark); white on coral 3.11 (light) and 2.88 (dark).
- `aria-keyshortcuts` strings (`Control+K`, `Meta+K`), `aria-describedby` append and "never overwrite `aria-keyshortcuts`" match `add-shortcut-aria.ts`, `add-tooltip-aria.ts` and `append-id.ts`.
- CSS examples: bar `inset-block: 1rem auto` overrides the zero-specificity placement; tooltip animation off with `0ms` durations and `travel: 0px` matches the variables used in `tooltip.css`.
- Anchors: both TOCs and all 34 internal links per README resolve with GitHub slugs (accents included); both have 51 headings and the same structure.
- Bundle table equals `stage-7-implementation-notes.md`, re-measured after `bun run build` with `gzip -9` (30169/8100, 54532/13591, 9839/1565, 25196/5248).
- Privacy: no routes, models, prices, customers or internal URLs in the READMEs, plan notes or new tests. The "How this is built" section is accurate; the package is `0.0.0` and `private`, and the READMEs say nothing is published.
- plan.md: phase 3 notes agree with spec.md "What changed during implementation" and the stage reports. Phase 5 and the "Versioning has not started" line are intact.
- Deferred list matches spec.md section 13 (one item was missing, see fix 5).

## Fixes made (documentation only, both languages)

1. `README.md` and `README.es.md`, "Public exports" for `lanzate-shortcuts/react`: the list had only the hooks and the provider. Added the eight components and their 18 public types (checked against `src/react/index.ts`). This was the one stale claim that mattered for the public API.
2. `ShortcutBadge` paragraph: it said a caller `title` wins. In the code, `aria-label` falls back to the combination when only `title` is given, so `title` only replaces the hover text. Reworded.
3. Bar tone: the dimmed key caps and labels are only in the `stacked` layout (`bar.css`). The prose and the contrast table row now say "Key caps (stacked)". The test row is also named "stacked".
4. Layout shift note: the example creates a registry; added that it must be passed to `ShortcutProvider` (the default registry cannot be configured).
5. Deferred list: added "a mode-aware option" for the tooltip (spec section 13).
6. `plan.md`: phase 3 line now says "Done on `feature/visual-polish` (2026-12-12, merge pending)" instead of an unqualified "Done".
7. `tasks.md`: the stage 7 task text said twenty-five tooltip variables; changed to twenty-six. Ticked the four remaining boxes (tests/dist, e2e, toggle hover, contrast re-run). `spec.md`: added a "Stage 7 (code review round 1)" block to "What changed during implementation".
8. Ran Prettier on the two READMEs after the table column widened. The "Status: in review" line was set to `ready for owner approval`, as requested.

## Findings

1. minor, README.md and README.es.md (tone paragraph): after Prettier, one line is longer than the rest because of the in-place rewrite. Cosmetic only, `format:check` passes.
2. minor, tasks.md: the `ready for owner approval` status is not in the list of statuses in `feature-pipeline.md` section 5. It was used because the coordinator asked for it. Suggest adding it to the guide.

No blocking or important findings.

## Questions for the user

None.

## Files touched

- `README.md`, `README.es.md`, `agent-os/plan.md`
- `agent-os/specs/2026-12-06-visual-components/tasks.md`, `spec.md`
- `agent-os/specs/2026-12-06-visual-components/reviews/stage-7-code-review-1.md` (this file)
- Scratch only (outside the repo): extracted examples, `tsconfig` and contrast script in the scratchpad.
