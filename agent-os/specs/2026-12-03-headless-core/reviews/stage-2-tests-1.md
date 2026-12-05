# Stage 2 tests, round 1

Stage: matching a key event and focus rules (`feature/key-matcher`). Date: 2026-12-04. Result: DONE, WITH REMARKS.

## Tests written
- `tests/helpers/key-event.ts`: `createKeyEvent(init)` builds a plain `ShortcutKeyEvent` (no DOM), with a `preventDefault` counter and an `altGraph` switch for `getModifierState`.
- `tests/core/keys/match-event.test.ts` (no DOM, 90+ cases, includes `assertMatchableByCode`):
  - shifted symbols: `"?"` on US, AZERTY, QWERTZ; `"!"` US and AZERTY; `"shift+?"`; `"shift+/"` no match where key is `?`, match where `/` needs Shift; `"shift+1"` AZERTY yes, US no; exception off when another modifier is missing and off for `matchBy: "code"`.
  - letters, digits, named keys, `plus`, `comma` compare Shift exactly; Caps Lock (`key "K"`).
  - named and function keys; modifiers exact; `mod` on mac and other; explicit `meta`/`ctrl`.
  - AltGraph (with and without), event with no `getModifierState`.
  - IME: `isComposing`, `keyCode 229`, `key "Process"` for both `matchBy`; `Dead`/`Unidentified` ignored for `"key"` and allowed for `"code"` (alt+e on macOS).
  - non-string `event.key` (undefined, null, number, object, array) returns no match and does not throw; parsed shortcut with no steps.
  - `matchBy: "key"` never reads `event.code` (throwing getter).
  - non-QWERTY: QWERTZ y/z, AZERTY digit row and A/Q, Dvorak, by `key` and by `code`; macOS `alt+k` (`key "˚"`) and AZERTY Mac.
  - `matchBy: "code"`: every symbol of the table, digits, named keys, `comma`, symbol outside the table never matches.
  - `assertMatchableByCode`: accepts table symbols, letters, named keys; rejects `?`, `!`, `@`, `plus`, `mod+?` with a `ShortcutParseError` quoting the input and suggesting `shift+` / `matchBy: "key"`.
  - purity: no mutation of event or parsed shortcut; runs with no `document`.
- `tests/core/keys/focus.test.ts` (opt-in DOM via happy-dom, `cleanupDom` in `afterAll`):
  - text, search, email, url, tel, password, number, date, time, month, week, missing and unknown type, any case: block; textarea, select: block.
  - checkbox, radio, button, range, color, file, image, submit, reset, plain button, link, div: do not block.
  - contenteditable `""`, `true`, `plaintext-only` block; `false` does not; descendants of editable block; `contenteditable="false"` nested in editable does not; editable inside a `false` parent does.
  - duck-typed `isContentEditable`; non-element targets (document, window, null, undefined, string, number, object without `nodeType`).
  - composed path through shadow DOM wins over `event.target`; fallback when `composedPath()[0]` is not an element.
  - `isInsideSelector`: self, ancestor, several selectors, empty list, non-elements, no `closest`, shadow DOM, invalid selector calls `onInvalid` and is ignored (also when mixed with a valid one), no DOM mutation.

## Runs
- `bun test tests/core/keys`: 356 pass, 0 fail (before the helper change below).
- `bun test` (whole suite, includes `core-env.test.ts` and `smoke.test.ts`): 359 pass, 0 fail, 6 files.
- `bun run typecheck`: clean. `bun run lint`: clean.
- `prettier --check` on the new files: clean. It warns on the stage 1 test files (CRLF), not part of this stage.

## Findings
1. **important** `tests/dom.ts:5`: the DOM is registered when the module is first imported, and Bun caches the module. The second test file that imports `./dom` gets no DOM because the first file's `afterAll(cleanupDom)` already unregistered it. `focus.test.ts` failed in the full suite (51 failures, `document is not defined`) while passing alone; `smoke.test.ts` only works because it runs first. I did not touch `dom.ts`. In `focus.test.ts` I added a `beforeAll` that registers the DOM again when needed. Proposal: change `dom.ts` to export a `setupDom()` that every DOM file calls in `beforeAll`, and update the standard in `agent-os/standards/testing/test-writing.md`. Stages 5, 7 and 8 will have many DOM files, so this needs fixing before then.
2. **minor** `src/core/keys/focus.ts:62-77`: `onInvalid` is called on every event for a bad selector (code review finding 4). Stage 4 must dedupe, and its test must prove one warning.
3. **minor** `src/core/keys/focus.ts`: `closest` and `parentElement` stop at a shadow root, so a `contenteditable` host outside the shadow tree is not seen (code review finding 5). Not tested; README note in stage 8.
4. Library bugs: none found. Code review findings 1 (non-string `key`) and 3 (`Dead` for `matchBy: "code"`) are already fixed in the working copy and are covered by tests.

## Questions for the user
None.

## Manual check
Stage 2 has no visible behavior and no listener yet (stage 5). The only manual steps are:
1. In `C:\Users\user\code\NextJS\lanzate-shortcuts` run `bun test`. Expect 359 pass, 0 fail.
2. Run `bun test tests/core/keys/focus.test.ts` alone, then again after `bun test tests/smoke.test.ts tests/core/keys/focus.test.ts`. Both must pass.
3. Run `bun run typecheck` and `bun run lint`. Both must be clean.
Real-device checks (Mac `⌘`, non-US layout, `alt+e` Dead key, IME, screen reader, mobile) cannot be done until stage 5 adds the listener. They are listed for then:
- Mac keyboard: press `⌘K` for `mod+k`; Ctrl+K must not fire it.
- US layout: press `?` (Shift+/) for `"?"`; `"shift+/"` must not fire.
- AZERTY or QWERTZ layout: `"?"`, `"!"` and `"z"`/`"y"` follow the keycap; with `matchBy: "code"` they follow the position.
- macOS Option+E with `matchBy: "code"` and `alt+e` fires; with the default `matchBy` it does not.
- IME (Japanese or Chinese): composing text in an input does not fire shortcuts.
- Windows with a layout that has AltGr (for example Spanish): AltGr+Q (`@`) matches `"@"`.
- Focus: a text input, textarea, select and contenteditable block shortcuts; a checkbox, radio, button and range do not.
