# Stage 1 code review, round 1

Folder: `agent-os/specs/2026-12-03-headless-core/`. Branch: `feature/key-parser` (uncommitted changes).
Files reviewed: `src/core/key-names.ts`, `parse-keys.ts`, `platform.ts`, `format-keys.ts`, `index.ts`, and the
`tasks.md` status.

## Result: DONE

No blocking or important findings. Stage 1 status set to `in tests`.

## Checks run

- `bun run typecheck`: clean. `bun run lint`: clean. `bun test`: 3 pass, 0 fail (existing `core-env` and `smoke`).
- A scratch probe (outside the repo) ran about 40 inputs through `parseKeys` and both platforms through the
  formatters. All rejections in spec 4.1 throw `ShortcutParseError` with a message that quotes the input: empty,
  whitespace-only, `"mod++k"`, `"shift"`, `"ctrl+ctrl+k"`, `"mod+ctrl+k"`, `"mod+meta+k"`, `"g i"` (mentions
  sequences), `"mod+,"` (suggests `comma`), `"a,b"`, `"mod++"` and `"+"` (suggest `plus`), unknown keys, `f0`, `f25`.
  Accepted: `Mod+Shift+K` -> `mod+shift+k`, `mod+comma`, `mod+plus`, `?`, `shift+/`, `shift+1`, `mod+.`, `mod+[`,
  `esc` -> `escape`, `mod + K`.
- Prototype keys (`constructor`, `toString`, `__proto__`) are rejected as unknown keys: the `Object.hasOwn` guards work.
- Mac: `mod+shift+k` -> `⇧⌘K`; other: `Ctrl+Shift+K`. ARIA: `Meta+,` on mac and `Control+,` on other for `mod+comma`;
  order Control, Alt, Shift, Meta, key.

## Review against the spec

1. Correctness: matches 4.1 and 4.2. `normalized` order is mod, ctrl, alt, shift, meta, key. `mod` stays unresolved in
   `parseKeys` and resolves only in `format-keys.ts`. `detectPlatform` guards `navigator` and uses `||` between sources.
2. All paths: nothing else in the repo reads or writes these modules yet (no callers). Barrel is the only consumer.
3. Public API (all new, additive, no break at `0.0.0`): values `parseKeys`, `isShortcutParseError`, `detectPlatform`,
   `formatShortcut`, `getKeyParts`, `getAriaKeyShortcuts`; types `KeyCombo`, `ParsedShortcut`, `ShortcutParseError`,
   `Platform`, `FormatOptions`. This is exactly the stage-1 subset of spec 3.4. `createShortcutParseError` and every
   `key-names` helper stay internal (not in the barrel). All optional fields are `?: T | undefined`. There is no CSS,
   `data-*` or `ls-*` change.
4. SSR: no `window`, `document`, `localStorage` or `navigator` access at import time (grep of `src/core` found none
   outside the `typeof navigator` guard inside `detectPlatform`). The key tables are plain constants.
5. Accessibility: the ARIA strings use resolved names as specified.
6. Cleanup: no listeners or state in this stage.
7. Fidelity: all five tasks ticked and verified. No extra exports. No differences from the plan, so `spec.md` has no
   new "What changed during implementation" entry. `plan.md` is not affected. There is no `CHANGELOG.md` yet, so no
   entry.
8. Conventions: functions only, no classes (ESLint passes), English everywhere, no React, no Next.
   `Object.hasOwn` is ES2022, which matches `target`/`lib` and `engines.node >=22`.
9. Privacy (audit-template section 10): no Lanzate code, routes, table or model names, prices, customer data, keys or
   internal URLs in the diff. The only `lanzate` hits are the package name. Demo strings are generic. Authorship
   check: no `Co-Authored-By` in code or docs touched (nothing committed yet).

## Findings

1. minor, `src/core/format-keys.ts:42-65`. `getKeyParts` and `getAriaKeyShortcuts` each repeat the same
   resolve-and-push modifier sequence. It is small, but a shared table of `[flag, macLabel, otherLabel, ariaName]` would
   keep display and ARIA order in one place. Propose: optional refactor, not required now.
2. minor, `src/core/key-names.ts:46` (`plus`) and `format-keys.ts`. `formatShortcut("ctrl+plus", { platform: "other" })`
   gives `Ctrl++`, and `getAriaKeyShortcuts` gives `Control++`. Spec 4.2 says `plus` displays as `+`, so the display is as
   specified. For ARIA, `+` is also the separator in `aria-keyshortcuts`, so the value is ambiguous. Propose: ask the
   owner whether the ARIA name should be `Plus` (spec 4.2 does not say). The tester should pin whichever is chosen.
3. minor, `src/core/key-names.ts:93`. `getKeyDisplay` upper-cases with `toUpperCase()`, so `ß` shows as `SS`. Edge
   case only; the spec says "single chars upper-case". Propose: leave, or note in the README (stage 8).
4. minor, `src/core/parse-keys.ts:44`. `isShortcutParseError` uses `instanceof Error`, which fails for an error created
   in another realm (iframe). Checking `name` only would match spec 4.1 ("checks `name`") more literally. Propose:
   `typeof value === "object" && value !== null && (value as { name?: unknown }).name === PARSE_ERROR_NAME`.
5. minor, `src/core/parse-keys.ts:88-93`. `"ctrl+ "` and `"k+"` get the message "the `+` key must be written plus".
   That is accurate, but `"ctrl+ "` is likely a trailing-space typo. Not worth changing.

## Notes for `feature-tester` (stage 1 tests)

- Cover the probe cases above plus: `String(keys)` coercion is not part of the type, do not test it.
- `getEventCode("plus")` is `undefined` (no physical code), `getEventCode("?")` is `undefined`, `getEventCode("/")` is
  `"Slash"`. These are internal; test them only if stage 2 needs them.
- `detectPlatform` needs a stubbed `navigator` including an empty `userAgentData.platform` falling back to
  `navigator.platform`, and no `navigator` at all.

## Questions for the user

1. Should the ARIA name of the `plus` key be `Plus` instead of `+` (finding 2)? Options: A) keep `+` as specified
   (ambiguous with the separator), B) `Plus`. Recommendation: B, as a documented spec change; low impact because
   `plus` is rare.

## Files touched by this review

- `agent-os/specs/2026-12-03-headless-core/tasks.md` (stage 1 status `in review` -> `in tests`)
- `agent-os/specs/2026-12-03-headless-core/reviews/stage-1-code-review-1.md` (this report)
