# Stage 1 tests, round 1

Folder: `agent-os/specs/2026-12-03-headless-core/`. Branch: `feature/key-parser` (uncommitted). Result: DONE.

## Tests written (no DOM, no `tests/dom.ts`)

`tests/core/parse-keys.test.ts`
- Shape: one step, `mod` stays unresolved (`ctrl` and `meta` false), bare key, no modifiers.
- Normalization: case-insensitive, whitespace trimming, modifier order (mod, ctrl, alt, shift, meta), all modifier and
  key aliases, every named key, `f1` to `f24`, symbols (`?`, `!`, `/`, `mod+.`, `mod+[`, `shift+/`, `shift+1`,
  `shift+?`), `comma`, `plus`, `"?"` vs `"shift+?"` differ, non-BMP character.
- Rejections (spec 4.1): empty, whitespace-only, `mod++k`, `+k`, modifier as key, duplicate modifier (also via
  aliases), `mod` with `ctrl` or `meta`, unknown key, `f0`, `f25`, unknown modifier, whitespace in the key part
  (`g i`, `mod+g i`, tab, newline, message says "key sequences are not supported yet"), bare `,` and `mod+,` (suggest
  `comma`), `a,b`, `mod++` and `+` (suggest `plus`). Every message quotes the input.
- Prototype-key names (`constructor`, `toString`, `__proto__`, `valueOf`, `hasOwnProperty`, ...) rejected as keys and
  as modifiers, with a `ShortcutParseError`.
- `isShortcutParseError`: error from `parseKeys`, plain `Error` with the name, plain object with the name (other
  realm), false for other errors, wrong case, non-objects, null, non-string name.

`tests/core/format-keys.test.ts`
- `detectPlatform` with a stubbed `globalThis.navigator` (descriptor saved and restored in `afterEach`): no navigator,
  `userAgentData.platform` first, empty `userAgentData.platform` falling back to `navigator.platform`, empty platform
  falling back to `userAgent`, mac/iPhone/iPad/iPod vs Windows/Linux/Android, all sources empty.
- `getKeyParts` mac (`⌃ ⌥ ⇧ ⌘`) and other (`Ctrl Alt Shift Meta`), platform order, `mod` resolution, key labels.
- `formatShortcut`: mac no separator, other `+`, `plus` shows `+`, `ParsedShortcut` input, same parsed value gives
  different output per platform, no mutation, invalid string throws, empty `steps`.
- Default platform from `detectPlatform`, `platform: undefined` means default, explicit platform wins.
- `getAriaKeyShortcuts`: `Meta+K` / `Control+K`, order Control, Alt, Shift, Meta, key, key names, `Meta+,`, `plus` is
  `Plus` (display stays `+`).
- SSR safety: formatters work with no `navigator`, `window` or `document`.

## Runs

- `bun test tests/core`: 210 pass, 0 fail.
- `bun test` (whole suite, includes `core-env.test.ts` and `smoke.test.ts`): 212 pass, 0 fail.
- `bun run typecheck`: clean (src and tests). `bun run lint`: clean.

## Findings

None. No library bug found. Notes from the code review are confirmed by tests: `isShortcutParseError` checks only
`name` (review finding 4 already fixed), `plus` ARIA name is `Plus` (review question 1, option B, already in code and
pinned by a test). `ß` upper-casing to `SS` (review finding 3) is not tested on purpose.

## Questions for the user

None.

## Manual check (for the owner)

Run from the repo root `C:\Users\user\code\NextJS\lanzate-shortcuts`. No dev server is needed.

1. `bun test tests/core`: expect 210 pass, 0 fail. Then `bun test`: expect all pass.
2. Create a scratch file outside the repo (for example `scratch.ts` in your temp folder, importing
   `C:/Users/user/code/NextJS/lanzate-shortcuts/src/core/index.ts`) and run it with `bun`, or use `bun repl`.
   - `parseKeys("Mod+Shift+K").normalized` is `"mod+shift+k"`.
   - `parseKeys("g i")` throws; the message contains "key sequences are not supported yet".
   - `parseKeys("mod+,")` throws; the message suggests `comma`. `parseKeys("mod+comma")` works.
   - `parseKeys("mod++")` throws; the message suggests `plus`.
   - `formatShortcut("mod+k", { platform: "mac" })` is `⌘K`; with `"other"` it is `Ctrl+K`.
   - `getAriaKeyShortcuts("mod+plus", { platform: "other" })` is `Control+Plus`.
3. Real Mac keyboard (if you have one): run `bun -e 'import {formatShortcut} from "<path>/src/core/index.ts"; console.log(formatShortcut("mod+shift+k"))'`
   on the Mac. Expect `⇧⌘K`. On Windows or Linux, expect `Ctrl+Shift+K`. Bun has its own `navigator`, so this checks the
   runtime, not a browser; the browser check comes with the demo in phase 3.
4. Non-US layout and screen reader: not applicable yet. Stage 1 has no key event or DOM output. Layout checks start in
   stage 2 and `aria-keyshortcuts` announcement checks in phase 3 (hints). Visual look of hints, the three modes and
   mobile: phase 3.
5. Confirm `git status` shows only the stage-1 files plus the two new test files, and that nothing was committed.

## Files touched

- `tests/core/parse-keys.test.ts` (new)
- `tests/core/format-keys.test.ts` (new)
- `agent-os/specs/2026-12-03-headless-core/reviews/stage-1-tests-1.md` (new)
- `agent-os/specs/2026-12-03-headless-core/tasks.md` (stage 1 status `in tests` -> `ready for manual QA`)
