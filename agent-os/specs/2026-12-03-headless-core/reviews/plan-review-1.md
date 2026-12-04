# Plan review, round 1: headless core

Reviewed: `spec.md`, `tasks.md` against `planning/requirements.md`, `agent-os/plan.md`, `AGENTS.md`, `package.json`,
`tsup.config.ts`, `tsconfig*.json`, `eslint.config.js`, `tests/`.
There are no earlier reviews. The repo has no callers yet (`src/core/index.ts` and `src/react/index.ts` are `export {}`),
so the "all callers" check reduces to the files below, which I verified.

## Result: BLOCKED

One blocking finding (finding 1: the matcher rejects `?`-style keys) and several important ones.

## Requirement coverage

| Requirement (✅ / 💡) | Spec section | Stage | Status |
|---|---|---|---|
| String with one combination (`"mod+k"`, `"shift+/"`, `"escape"`) | 4.1 | 1 | Gap: `,` key unwritable (finding 3); `?` / `shift+1` fail (findings 1, 2) |
| `mod` = ⌘ on Mac, Ctrl elsewhere | 4.2, T11 | 1 | OK |
| No sequences in 0.1; format must not block them later | 4.1, 3.4 (`steps` tuple) | 1 | Weak: tuple widening is breaking for readers (finding 5) |
| `label`, `scope`, `enabled`; `resolveLabel` | 3.1 | 4 | Partly: `label` made optional (T2); `resolveLabel` unreachable without a provider (finding 12) |
| Framework-agnostic core + `useShortcut(keys, handler, options)` adapter | 3.1, 3.2, 4.11 | 4, 6 | OK |
| Match by `event.key` by default | 4.3 rule 5 | 2 | Deviates through code fallbacks (findings 2, 4) |
| Opt-in `event.code` | 4.3 rule 7, `matchBy` | 2 | OK |
| Same combination, same scope: last wins | 4.5 | 4 | OK |
| Dev warning names both, silent in production | 4.5, 4.9 | 4 | Likely not met in Vite and browser targets (finding 6) |
| Scope stack, innermost wins, fall-through | 4.6 | 4 | OK; `exclusive` is Q2 (finding 8) |
| Replaces `modalDepth` and `if (!isInX)` | 4.6 | 4 | Only with Q2 option A (finding 8) |
| Global scope always at the bottom | 4.6 | 4 | OK |
| No firing in input/textarea/select/contenteditable | 4.4 | 2 | Refined by Q4 (finding 9) |
| `enableInInputs` opt-in | 4.4 | 2, 4 | OK |
| `ignoreWhenFocusWithin` | 4.4 | 2 | OK |
| Default global registry, no provider | 3.1, 8 | 4 | OK |
| `createShortcutRegistry()` + optional provider | 3.1, 3.2 | 4, 6 | OK |
| Three modes, default `bar` | 4.8 | 3 | OK |
| Persist in `localStorage`, configurable key, swappable `get`/`set` | 4.8 | 3 | OK |
| First render stable default, storage after mount | 4.8, 4.13 | 3, 7 | OK |
| Storage unavailable: memory, nothing breaks | 4.8 | 3 | OK |
| `preventDefault()` by default, per-shortcut opt-out | 4.6 | 4 | Gap on repeat (finding 10) |
| `src/core` never imports React; zero deps; no Next | 2, 5, 12 | all | OK (ESLint already enforces) |
| Functions only, strict TS | 3, 4.1 | all | OK, with a typing remark (finding 13) |
| Labels show ⌘ / Ctrl; core exposes what is needed | 4.2 | 1 | OK |
| Registry exposes what `aria-keyshortcuts` and `disabled` mode need | 4.2, 6, 7 | 1, 4 | OK, but listing is wrong for the bar (finding 7) |
| Demo data invented | 12 | 7 | OK |
| 💡 Registry listable and subscribable | 4.10 | 4 | OK |
| 💡 Tests: layouts, IME, repeat, unmount mid-press, nested scopes, conflicts, inputs, SSR, cleanup | 10 | 1-7 | Mostly; see finding 15 |

## Findings

### 1. blocking: shift is compared exactly, so keys that need Shift cannot be written without `shift+`
`spec.md:4.3 rule 4` (and Q1 option B, `spec.md:632`).
Rule 4 requires `combo.shift === event.shiftKey` for every key. On a US layout `?` is produced with `shiftKey: true`,
so the combo `"?"` never matches. Q1 option B ("people write `?`") therefore cannot work as written. The same holds
for `!`, `@`, `:`, `_` and so on, on any layout. Rule 6 also contradicts itself: it applies only to a
"single non-alphanumeric character", but its table lists `Digit1 -> 1`, so `"shift+1"` (where `event.key` is `!`) is
never matched.
Proposal: for a single non-letter character key, treat `shiftKey` as incidental when the combo has no `shift` and
`event.key` already equals the token. Keep the exact comparison for letters, digits and named keys. Fix the rule 6
condition or the table so they agree. Add tests for `"?"`, `"shift+/"`, `"shift+1"`, `"!"` on US, AZERTY and QWERTZ.

### 2. important: rule 6 (physical fallback) fires on the wrong key on other layouts
`spec.md:4.3 rule 6`.
The table is a US-position map applied whenever `event.key` did not match. On QWERTZ the physical `Slash` key is `-`
(shifted `_`), so `shift+-` would trigger `"shift+/"`. This breaks the ✅ rule "`event.key` by default" exactly on the
layouts that decision C3 says must be tested. Rule 5's fallback has the same problem.
Proposal: restrict the code fallback to when `event.key` is not a printable ASCII character that differs from the
token (that is, only when the browser gave a dead or non-printable key), or drop it and document `matchBy: "code"` for
position-based use. Needs the owner's answer to Q1 (see Questions).

### 3. important: the `,` key cannot be registered, yet the spec relies on it
`spec.md:4.1` (rejects `,` and whitespace "inside the key part") against `spec.md:4.3 rule 6` (`Comma -> ,`).
`"mod+,"` is a very common settings shortcut and is unwritable. There is no `comma` named key (only `plus` exists).
Proposal: add `comma` (and decide about `space`, already named) or let a lone trailing `,` after `+` be the key.
Add parse tests for `"mod+,"`, `"mod+plus"`, `"mod+."`, `"mod+["`.

### 4. important: macOS Alt fallback is wrong on non-QWERTY Mac layouts
`spec.md:4.3 rule 5` (Alt fallback).
`Alt+A` on a Mac AZERTY keyboard has `event.code === "KeyQ"`. The fallback compares `code` to `KeyA`, so it does not
match; and the combo `"alt+q"` fires when the person presses the key labelled `A`. This is the layout case C3 asks to
test, and it is silently wrong.
Proposal: do not guess. Either document that Alt shortcuts with letters should use `matchBy: "code"`, or limit the
fallback to when `event.key` is a non-ASCII symbol and accept QWERTY-position semantics, stated in the docs. Add an
AZERTY-on-Mac test.

### 5. important: `ParsedShortcut.steps` as a one-element tuple is not a safe hook for sequences
`spec.md:3.1` (`steps: readonly [KeyCombo]`) and `spec.md:3.4`.
Widening `readonly [KeyCombo]` to `readonly KeyCombo[]` is breaking for consumers: `steps[0]` becomes
`KeyCombo | undefined` under `noUncheckedIndexedAccess`, and code that destructures the tuple breaks. The requirement
says sequences must not force a breaking change. Also `KeyCombo`, `ParsedShortcut` and `ShortcutEntry.parsed` enlarge
the public surface only because phase 3 "might" need them.
Proposal: type it `readonly KeyCombo[]` now (document "always length 1 in 0.x"), or do not export `parsed` / `KeyCombo`
and expose only `normalized`, `getKeyParts(entry.keys)` and `getAriaKeyShortcuts(entry.keys)`, which already accept
strings. The second is smaller and safer.

### 6. important: default dev detection is likely silent in the most common browser setups
`spec.md:4.9`, Q3 (`spec.md:634`).
`globalThis.process?.env?.NODE_ENV` is not a literal `process.env.NODE_ENV`, so bundlers (Vite define, webpack
DefinePlugin) do not replace it. In a Vite client app `process` does not exist, so `"auto"` is always silent. The ✅
requirement is "in development a warning names both shortcuts"; by default that is not delivered where most people
run it, and the plan's fix is "pass `warnings: true`". It also keeps the warning code in production anyway.
Proposal: use the literal expression guarded for absence, with a local type so `"types": []` still compiles:
`declare const process: { env?: { NODE_ENV?: string } } | undefined;` then
`try { return process?.env?.NODE_ENV !== "production" } catch { return false }`. Bundlers replace
`process.env.NODE_ENV`; Node and Bun read it at runtime. Check the exact shape on Vite and Next in the manual step
(tsup does not rewrite it). Q3 option A stays the recommendation, with this form.

### 7. important: `getActiveShortcuts()` lists shortcuts that cannot fire
`spec.md:3.1` (`getActiveShortcuts`), `4.6`.
It returns one winner per (scope, combination), so a lower-scope shortcut with the same combination as a higher-scope
one is listed too, although the higher one always wins. With an `exclusive` scope open, every lower-scope shortcut is
listed but dead. The contextual bar (phase 3) would show duplicates and unreachable keys, which is the main purpose of
the registry.
Proposal: make `getActiveShortcuts()` the set that can currently fire (dedupe by resolved combination across the
stack, stop at an exclusive scope), or add a `shadowed` flag to the entry. Add tests for both cases.

### 8. important: `exclusive` scopes are added before the owner decides (Q2) and shape stage 4
`spec.md:149-152`, `4.6`, `tasks.md:99,235`.
The ✅ requirement is fall-through, and it also says the stack "replaces `modalDepth`". Pure fall-through does not
block page shortcuts under a modal, so the two statements conflict and `exclusive` is a new option. The spec already
implements it and the stage 4 Done criteria depend on it, with the question only noted in assumptions.
Proposal: keep `exclusive` out of the stage 4 tasks until Q2 is answered, or mark it explicitly as pending. If kept,
add tests: exclusive with and without a match, exclusive popped by StrictMode, exclusive under a non-top scope.

### 9. important: Q4 changes a ✅ decision and tasks.md implements it by default
`spec.md:4.4`, Q4; `tasks.md:58` ("implemented as recommended unless the owner decides otherwise").
The requirement says shortcuts do not fire in `input`. The spec lets them fire in checkbox, radio, range and so on.
It is a good idea, and it is raised as a question, but stage 2 must not start before the owner answers. Same for Q1.
Proposal: add "Q1 and Q4 answered" as an explicit precondition of stage 2, and Q2 and Q3 of stage 4, instead of a
default that is implemented.

### 10. important: key repeat is not consumed, so the browser default runs on every repeat
`spec.md:4.3 rule 2`.
"The press is not consumed" means `preventDefault()` is not called on a repeat for a shortcut that matched. Holding
`mod+s` or `mod+d` then triggers the browser action repeatedly after the first press was blocked.
Proposal: on a repeat of a matching shortcut without `allowRepeat`, still call `preventDefault()` (when enabled) and
return `true`, without running the handler. Test it.

### 11. important: the tsup fallback conflicts with the `"use client"` banner, and the check does not test runtime
`spec.md:2` (tsup row) and `5`, `tasks.md:171`.
Today there are two configs, so `src/react` bundles its own copy of `src/core`. "Switch to one config with shared
chunks" would put the banner on every entry or, if shared, on core chunks; the banner is per config and `treeshake`
must stay off (plan "Phase 1 notes"). `build` plus `check:package` only check types and exports, not that two core
copies cooperate. The singletons use `Symbol.for` keys without a version, so two different installed versions of the
package would share a listener state shape and may break each other.
Proposal: (a) make the fallback concrete (keep two configs and mark core as `external` in the react config, resolving
`lanzate-shortcuts` through the package's own exports; that needs a self-reference, so verify it with
`publint` and `attw`); (b) add a build-level test in stage 6 that imports `dist/core` and `dist/react` and asserts
`getDefaultShortcutRegistry()` is the same object and a registry created in one entry attaches one listener only;
(c) put a version or shape marker in the `Symbol.for` key, for example `lanzate-shortcuts/listener/v1`.

### 12. minor: customizing the default registry is impossible
`spec.md:3.1`, `7`, T7.
`resolveLabel`, `hintMode.storageKey`, `storage`, `warnings` and `platform` exist only in `createShortcutRegistry`.
A React app with no provider cannot translate labels or change the storage key, though both are ✅ requirements.
Proposal: do nothing in code, but state in the README task that these need `createShortcutRegistry` plus
`ShortcutProvider`. Adding a configure function would be new surface; avoid it.

### 13. minor: `exactOptionalPropertyTypes` makes the options awkward from React
`spec.md:3.1` (`ShortcutOptions`), `tsconfig.json`.
With `exactOptionalPropertyTypes`, `enabled?: boolean` rejects `enabled={cond ? true : undefined}`, and consumers using
that flag get errors. Use `?: T | undefined` on every optional option. Also `ShortcutKeyEvent` uses `EventTarget`
from the DOM lib, so consumers on Node-only `lib` need `skipLibCheck`; mention it or declare a minimal local type.
Handlers also get only `ShortcutKeyEvent`, so `stopPropagation()` is not reachable; add it as optional if wanted.

### 14. minor: public API surface beyond the requirements
`spec.md:3.1`, T5.
Not asked for: `registry.dispatch` and `ShortcutKeyEvent` exported (tests can import them internally or use real
events with the DOM helper), `getKeyParts` plus `formatShortcut` plus `getAriaKeyShortcuts` (three overlapping
formatters; `getKeyParts` and `getAriaKeyShortcuts` are enough for phase 3 and `formatShortcut` is a join),
`ShortcutPatch`, `HINT_MODES`, `isHintMode`, `createMemoryStorage`, `GLOBAL_SCOPE`, `ShortcutParseError` (listed in
stage 1 but not in 3.1). Each is a promise under semver.
Proposal: keep `dispatch` and `ShortcutKeyEvent` internal (stage 2 and 5 tests import from `src/core/...` directly,
and an integration test uses real `KeyboardEvent`s from happy-dom); drop `formatShortcut` unless phase 3 needs it;
decide the rest explicitly and list them in the semver table. Same for `useShortcutScope` modal use: keep, it is needed.

### 15. minor: missing tests
`spec.md:10`.
Add: holding a shortcut (repeat) still prevents the default (finding 10); Caps Lock (`key` `"K"`); a shortcut
unregistered inside another shortcut's handler; handler that throws leaves the registry usable; conflict warning when
`update({enabled:true})` creates a conflict, and when `matchBy` differs (`key` and `code` versions of one combination
both match one event); `useShortcut` effect ordering (children register before parents, so "last wins" depends on
mount order; a changed `keys` or `scope` re-registers with a new `order` and can flip the winner, which should be
documented); initial register followed by an immediate no-op `update` notifies subscribers twice per mount; a
hydration test with `hydrateRoot` and a `console.error` spy (not only `renderToString` equality); two React roots on
one page.

### 16. minor: small points
- `spec.md:4.2`: `userAgentData?.platform ?? navigator.platform` does not fall back when `platform` is an empty
  string; use `||`.
- `spec.md:4.11`: an invalid `keys` string throws inside `useEffect`, which unmounts the tree. Consider a dev warning
  and skipping the registration instead; it is a product call, but a hints library crashing an app for a typo is harsh.
- `tasks.md` stage 6 mixes "register shortcuts" and the build investigation; if tsup needs work (finding 11) move
  that to its own earlier branch, `chore/react-bundle-shared-core`, before stage 6.
- Stage 4 is the largest (four commits, registry plus scopes plus warnings plus default); it is acceptable, but if the
  registry file passes about 300 lines split conflicts into `conflicts.ts`.

### 17. checks that passed (no finding)
- Privacy: no internal routes, tables, prices, customers, keys or URLs; labels are invented ("Open search",
  "Save draft"). No Lanzate code is reused. OK.
- Core never imports React: ESLint rule exists (`eslint.config.js`) and the spec adds no React in core. OK.
- No `process`/`document`/`window` read at import: consistent with `tests/core-env.test.ts:3-6`. The test relies on no
  other test file leaving a DOM registered; `tests/dom.ts` unregisters in `afterAll`, and new DOM tests must do the
  same.
- SSR: effects register nothing on the server; `useShortcuts`, `useHintMode` and `usePlatform` use stable server
  snapshots. OK. The default registry is shared across requests, documented in section 8.
- Conventions: functions only, kebab-case files, English, Conventional Commit scopes (`feat(core)`), branch names
  `feature/*` match D2. No co-author trailer in any commit message of the plan.
- Packaging: no new export subpath, no new dependency, peer React `^18.2 || ^19` and the hooks used exist in 18.
- Stage ordering and independence of stages 1 and 3 are correct; each stage keeps the library building while it is
  pre-release (`private: true`).

## Questions for the user

1. **Q1, `"shift+/"` and shifted symbols.** Options: A, keep a physical-position fallback but only when `event.key` is
   not a printable character (safe on QWERTZ and AZERTY); B, no fallback, people write `"?"`, with finding 1 fixed so
   `"?"` really matches; C, the spec as written (US table, false positives on other layouts).
   Recommendation: B plus the finding 1 fix, with `matchBy: "code"` documented for position-based shortcuts. It
   keeps the ✅ "`event.key` by default" intact.
2. **Q2, modals.** Options: A, `pushScope(scope, {exclusive: true})`; B, modals register no-op shortcuts.
   Recommendation: A (it is the only way to honor "replaces `modalDepth`"), with `getActiveShortcuts()` reflecting it
   (finding 7).
3. **Q3, dev detection.** Recommendation: the guarded literal `process.env.NODE_ENV` form of finding 6, plus the
   `warnings` option.
4. **Q4, input types.** Recommendation: A (refine as in 4.4), after the owner explicitly confirms it overrides the
   literal ✅ wording.
5. **New:** is `label` optional (T2) acceptable, given the requirement says registration takes "at least `label`"?
   Recommendation: yes, optional, but flag unlabeled entries in dev with a warning only if a bar renders them.
6. **New:** should `dispatch`, `ShortcutKeyEvent`, `formatShortcut` and `parsed` be public? Recommendation: no
   (finding 14 and 5), keep them internal until phase 3 proves a need.

## Files touched

- `C:\Users\user\code\NextJS\lanzate-shortcuts\agent-os\specs\2026-12-03-headless-core\reviews\plan-review-1.md` (created; the
  only file written)
