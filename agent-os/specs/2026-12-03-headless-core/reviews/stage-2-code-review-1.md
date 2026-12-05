# Stage 2 code review, round 1

Stage: matching a key event and focus rules (`feature/key-matcher`). Date: 2026-12-04.
Result: WITH REMARKS. Stage stays `in review`.

## Verified
- `bun run typecheck`, `bun run lint`, `bun test` (212 pass) are green. `format:check` warns on 6 files; none of the new stage 2 files is listed. The warned files (`index.ts`, `format-keys.ts`, `parse-keys.ts`, `named-keys.ts`, two stage 1 tests) predate this stage (CRLF in the working copy); not a stage 2 finding.
- Edge cases run with a scratch script against `matchesEvent` (`platform: "other"`):
  - `"?"` matches on US, AZERTY and QWERTZ (`shiftKey: true`, `key: "?"`). `"!"` on AZERTY without Shift matches.
  - `"shift+/"` does not match when `key` is `?`. `"shift+1"` does not match when `key` is `!`.
  - `"k"` with `key: "K"` and `shiftKey: true` does not match (letters compare Shift exactly); `key: "K"` with Caps Lock only matches.
  - AltGraph (`ctrlKey` and `altKey` true, `getModifierState("AltGraph")` true) matches `"@"`.
  - `matchBy: "code"` with `key: "Dead"` never matches.
- No `event.code` read on the `matchBy: "key"` path; `event.key` is read in the `matchBy: "code"` path only for the IME/dead-key guard.
- No `window`, `document`, `localStorage` or `globalThis` in `src/core`; `navigator` only inside `detectPlatform`. No DOM types (`FocusElement` is a duck type). No classes.
- Conventions: all types in `types/`, all constants in `constants/`, logic files hold only functions, files are 14 to 79 lines. `resolveModifiers` moved out of `format-keys.ts` and is shared, no duplication. Barrel exports only `ShortcutKeyEvent` (type), as planned.
- Privacy: no Lanzate code, routes, names, prices or data in the diff.
- Public API: one new type export, `ShortcutKeyEvent` (additive, no break). `matchesEvent`, `isEditableTarget`, `isInsideSelector`, `assertMatchableByCode` stay internal.

## Findings

1. **important** `src/core/keys/match-event.ts:38`: `event.key.toLowerCase()` throws `TypeError` when `event.key` is `undefined`. Confirmed with a script. Chrome autofill and some extensions dispatch `keydown` events with no `key`; the document listener (stage 5) would throw on every such event and break all shortcuts for that event. The type says `string`, but runtime input is not guaranteed. Propose: in `isImeOrDeadKey` (or at the top of `matchesEvent`) return no match when `typeof event.key !== "string"`; same guard is cheap for `event.code` in the code path (the strict `===` already tolerates it). Tester should add a case.
2. **important** `agent-os/specs/2026-12-03-headless-core/tasks.md` stage 2 task 4: the checkbox for `tests/helpers/key-event.ts` was ticked but the file does not exist (it belongs to the tests step). Reviewer unticked it. No code change needed; the implementer must not tick work that belongs to the tester.
3. **minor** `src/core/keys/constants/ignored-event-keys.ts` with spec 4.3 rule 1 and rule 7: `"Dead"` is ignored for `matchBy: "code"` too. On macOS, Option+E, I, N, U and backtick produce `event.key === "Dead"`, so `registry.register("alt+e", ..., { matchBy: "code" })` can never fire, although rule 7 recommends exactly `matchBy: "code"` for Alt shortcuts on macOS. The implementation follows the spec literally; the spec has the gap. Propose (spec decision, see question 1): apply the `Dead`/`Unidentified` guard only when `matchBy` is `"key"`, keep `isComposing` and `keyCode 229` for both.
4. **minor** `src/core/keys/focus.ts:62-77`: `isInsideSelector` calls `onInvalid` on every event for a bad selector. The spec says "reported once"; dedupe is expected from the warner in stage 4 (`createWarner`). Make sure stage 4 dedupes by selector, and test it there.
5. **minor** `src/core/keys/focus.ts:42-50`: `closest` and `parentElement` stop at a shadow root, so a `contenteditable` host outside the shadow tree is not seen when the target is inside it, and `ignoreWhenFocusWithin` selectors do not cross it either. `composedPath()[0]` handles the common case (target retargeting). Acceptable for 0.x; note it in the README (stage 8). Also, an invalid `contenteditable` value such as `"inherit"` counts as editable (spec: "other than false"); consistent with the spec.
6. **minor** `src/core/keys/code-match-support.ts`: the name says nothing about its content, and the function is not used yet. Propose renaming the file to `assert-matchable-by-code.ts` (one function, named after it) and checking in stage 4 that `register` calls it.

## Spec adherence
- 4.3 rules 1 to 7 and 4.4 implemented as written (modifier compare exact, shifted-symbol rule limited to `matchBy: "key"`, non-letter, non-digit, single character with `event.key === combo.key`; `plus` and `comma` are named keys, so Shift is exact).
- Done criterion "`matchBy: "code"` rejects symbols outside the table" is met by `assertMatchableByCode` (message quotes the input and suggests `shift+` or `matchBy: "key"`); `plus` also falls into this case, which is consistent with rule 6.
- Nothing extra, nothing missing from the plan other than tests (tester step).

## Documentation updated
- `tasks.md`: stage 2 helper checkbox unticked (finding 2); status stays `in review`. No change needed in `spec.md` (no deviation) or `plan.md`. `CHANGELOG.md` does not exist yet.

## Questions for the user
1. Should the `Dead`/`Unidentified` guard apply only to `matchBy: "key"`? Options: (a) keep as spec, document that Option+letter shortcuts on macOS cannot fire; (b) limit to `"key"` so `matchBy: "code"` Alt shortcuts work. Recommendation: (b).

## Files touched
- `agent-os/specs/2026-12-03-headless-core/reviews/stage-2-code-review-1.md` (new)
- `agent-os/specs/2026-12-03-headless-core/tasks.md` (one checkbox)
