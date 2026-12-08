# Stage 4 code review, round 1 (2026-12-08)

Branch `feature/with-shortcut`, uncommitted. Reviewed: `with-shortcut.tsx`, `shortcut-badge.tsx`, `add-shortcut-aria.ts`, the five type/constant files, `badge.css`, `with-shortcut.css`, `base.css`, `STYLE_FILES`, the barrel, and the edit to `tests/styles/styles-css.test.ts`.

Result: DONE (no blocking or important findings). Stage status set to `in tests`.

Verification: `bun run typecheck`, `bun run lint`, `bun run format:check` clean; `bun test` 888 pass, 0 fail.

## What was checked and holds

- aria-keyshortcuts / aria-describedby: one `cloneElement` call in `addShortcutAria`, only when `showHint && ariaKeyShortcuts !== false`; a single valid non-Fragment element only; `aria-keyshortcuts` not overwritten; the `useId` id is appended without a duplicate (split on whitespace, `includes`); nothing is added and no id is in the DOM in `bar`, `disabled`, `visible={false}`. `key` and `ref` survive `cloneElement`.
- Identity: `end` returns `<>{child}{hint|null}</>`, child always first; corners return a wrapper span that is always present, child first. Node, state and focus survive mode changes in both. `end` in `bar`/`disabled` is exactly the child. The corner wrapper has no role, id or ARIA, and its styles are zero-specificity.
- Hydration: `useId` called unconditionally; first render is the default `bar` mode, so server HTML is the child (or the wrapper) only; `useKeyParts` uses the `"other"` platform in the hydration render.
- Badge: `role="img"`; `aria-label` = full combination only when the caller gave neither `aria-label` nor `aria-labelledby`; `title` = combination unless caller `title`; main key only; `hideBelow` default `"never"`. WithShortcut default `"touch"`.
- CSS: every selector is `:where()`; only `--ls-*` variables (all exist in `tokens.json`: `badge.*`, `hint.offset`, `hint.corner-offset`, `key.outline-*`); logical insets, so RTL flips; hide-below, forced-colors and prefers-contrast present in `badge.css`. `STYLE_FILES` order is `base, hint, badge, with-shortcut`, so hide-below rules in `badge.css` come after the `display` rule.
- Base selector: every library element carries an `ls-*` class (`ls-hint__label`, `ls-keys`, `ls-keys__sep`, `ls-key`), so the generic selector loses nothing. The existing test was tightened, the `test.todo` was resolved (good).
- Conventions: functions only, types and constants in their own files, no React in core, no Next. Privacy grep of the diff: no hits.

## Implementer decisions

- Margin only on `[data-placement="end"]`: accepted (keeps corners clean). Recorded in spec.
- `pointer-events: none` only on corner rules: accepted (the standalone badge can still show its `title`).
- `aria-label` only when neither label attribute is given: accepted. Recorded in spec.
- Extra private `with-shortcut-appearance.ts`: accepted (not in the barrel; the public type is still the union).
- Generic `base.css` selector: accepted, closes the stage 3 note.

## Findings

1. minor, `src/react/hint/shortcut-badge.tsx:40`: when the caller passes `aria-label` (or `aria-labelledby`) but no `title`, `title` is still the library combination, which can differ from the caller's name and shows on hover. Spec 4.3 allows it. Proposal: keep as is, or set `title` only when no caller label is given. Not required.
2. minor, `src/react/hint/with-shortcut.tsx:68-79` and `:88-96`: the `ShortcutBadge` JSX is written twice with identical props. Proposal: build one `badge` element and reuse it. Not required.
3. minor, `src/react/hint/types/with-shortcut-props.ts:5`: `WithShortcutAppearance` appears in a public prop type but is not exported. It works (declarations inline it), but users cannot name it. Proposal: leave private, or export it and update the count in spec 3.1 (17 to 18).
4. minor (note for the tester): stage tests do not exist yet (`tests/react/hint/shortcut-badge.test.tsx`, `with-shortcut.test.tsx`, SSR case, corner CSS `:where` check). Also cover: a held-down mode change with an input value and focus kept, a child that already has `aria-describedby` containing the hint id, a Fragment child and text child (no attribute, no throw), and the touch hide-below on the corner badge with the wrapper kept.

## Public API changes

New exports from `lanzate-shortcuts/react`: `ShortcutBadge`, `ShortcutBadgeProps`, `WithShortcut`, `WithShortcutProps`, `WithShortcutPlacement`. New `data-*`/classes: `data-slot="badge"`, `data-slot="with-shortcut"`, `data-placement`, `ls-badge`, `ls-badge--sm`, `ls-badge--outline`, `ls-with-shortcut`, `ls-with-shortcut__hint`. No existing export, variable or attribute changed. No breaking change. `CHANGELOG.md` does not exist yet, so no entry.

## Questions for the user

None.

## Files touched by this review

- `agent-os/specs/2026-12-06-visual-components/tasks.md` (Status: in tests)
- `agent-os/specs/2026-12-06-visual-components/spec.md` (What changed during implementation, stage 4)
- `agent-os/specs/2026-12-06-visual-components/reviews/stage-4-code-review-1.md`
