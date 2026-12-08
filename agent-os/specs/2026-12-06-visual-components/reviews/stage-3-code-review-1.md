# Stage 3 code review, round 1 (2026-12-07)

Result: DONE. No blocking or important findings. Stage status set to `in tests`.

Checked: `bun run typecheck`, `lint`, `format:check` green; `bun test` 809 pass, 0 fail; `bun run build` and `check:package` (publint and attw with both CSS exports excluded) green. `ShortcutHint` is in `dist/react/index.js` only, none in `dist/core` (core unchanged).

## Verified

- Separator rule (spec 4.1): `separator` is `null` on Mac and `"+"` elsewhere; the `+` span is `aria-hidden`; spacing comes from `gap` in CSS, no whitespace text nodes. `usePlatform()` is called unconditionally; `useMemo` keyed on `keys` and `platform`. Invalid `keys` throws from `getKeyParts` with no try/catch.
- Hydration: server and hydration render use `"other"` through `usePlatform`, so `Ctrl+K` first and `⌘K` after mount. No `window`, `document` or storage in render. Index keys are fine (static list).
- `content="label-and-keys"` with empty or missing label renders keys only. Hint never reads the mode or sets `aria-hidden`, so it renders in `disabled`.
- Types and constants are in `types/` and `constants/`, one file per concept; logic files hold only functions. `KeyParts` is not exported from the barrel (private); the four option types and `ShortcutHintProps` are.
- CSS: every selector in `hint.css` and `base.css` is wrapped in `:where()` (media blocks included). Only `--ls-*` variables carry values; every variable used exists in the generated `theme.css`. Forced-colors uses system colors (no `--ls-*` needed there) and `prefers-contrast` is present. `hideBelow` rules come last (`touch`, `sm` 639.98, `md` 767.98, `lg` 1023.98) and match the type docs.
- `STYLE_FILES` is an explicit list (`base`, `hint`), a missing file throws with a clear message, output goes to `dist/styles.css` (ignored by git). `build:css` runs both scripts.
- `package.json`: `exports["./styles.css"]` added, `sideEffects` already covers CSS, `./styles.css` added to the attw exclusion (justified, same reason as `./theme.css`).
- Privacy grep on the diff (`lanzate`, price, route, customer): no hits. No Lanzate code; no data.

## Findings

1. minor, `src/styles/base.css:2`. Decision on implementer finding 1: make the selector generic now. Spec 4.8 says `base.css` is `:where(.ls-*) { box-sizing }`; the implementation scopes it to `.ls-hint, .ls-hint *`, so every later stage (badge, bar, tooltip, toggle) would have to edit it and a forgotten edit leaves a component without `box-sizing`. `.ls-*` is not valid CSS, so use `:where([class^="ls-"], [class*=" ls-"])` (zero specificity, matches the root and every nested `ls-key`, `ls-keys` and so on, and nothing else that has no `ls-` class). Not blocking for stage 3 because the hint is fully covered today; do it before or with stage 4 (the first stage that adds a second component), and the tester should assert it in `tests/styles`. Recorded in `spec.md` "What changed during implementation".
2. minor, `scripts/build-styles.ts:25`. `writeStyles()` is an extra export not in the plan; harmless (mirrors `writeTheme()`). Recorded in the spec.
3. minor, `src/react/hint/use-key-parts.ts:17`. `separator` is derived from `platform === "mac"`; it duplicates the knowledge in `formatShortcut` (`src/core/keys/format-keys.ts`, join rule). Acceptable and stated in the spec; if the core join rule ever changes, this must follow. Optional: the stage 3 tests should assert `separator` against `formatShortcut` output for both platforms.

## Public API changes (for CHANGELOG once it exists; no `CHANGELOG.md` yet)

- New exports from `lanzate-shortcuts/react`: `ShortcutHint`, types `ShortcutHintProps`, `HintContent`, `HintSize`, `HintVariant`, `HintHideBelow`.
- New package export `lanzate-shortcuts/styles.css`.
- New `data-*`: `data-slot` (`hint`, `hint-label`, `keys`, `key`, `separator`), `data-size`, `data-variant`, `data-hide-below`. New classes: `ls-hint`, `ls-hint--sm`, `ls-hint--outline`, `ls-hint__label`, `ls-keys`, `ls-keys__sep`, `ls-key`.
- No breaking change.

## Documentation updated

`tasks.md` stage 3: checkboxes verified, status `in tests`. `spec.md`: "What changed during implementation" (stage 3 lines). `plan.md` untouched (nothing it cites changed). `CHANGELOG.md` does not exist.

## Questions for the user

None.

## Files touched by the reviewer

`agent-os/specs/2026-12-06-visual-components/tasks.md`, `spec.md`, `reviews/stage-3-code-review-1.md`.
