# Stage 3 tests, round 1

Branch `feature/hint-mode-store`. Result: DONE (all green; stage set to `ready for manual QA`).

## Tests written (no DOM, no `tests/dom.ts`, no helper types needed)
- `tests/core/hint-mode/hint-mode-storage.test.ts` (12 cases): adapter creation never touches `localStorage`;
  bare-string read/write; missing key -> null; absent, `undefined` and `null` `localStorage`; getter that throws;
  throwing `getItem`/`setItem` (quota); `localStorage` read per call; `createMemoryStorage` (null, overwrite, per-key,
  isolated instances, never touches `localStorage`). `globalThis.localStorage` is stubbed and restored from its
  original descriptor in `afterEach`.
- `tests/core/hint-mode/hint-mode-store.test.ts` (43 cases): `HINT_MODES`, `isHintMode`; first state default and
  no read at creation; constant `getServerMode`; custom default; `defaultMode` not validated (documents current
  behavior, review finding 1); hydrate (valid, notify once, idempotent, equal-to-default, null, garbage, non-string,
  throwing get); `setMode` (persist, notify only on change, invalid -> TypeError with state/storage untouched, before
  hydrate prevents overwrite, throwing set swallowed); custom key, swappable storage, isolation; subscribe
  (unsubscribe twice, state updated before listeners, self-unsubscribe, unsubscribing a later listener, listener
  added during notify, same function twice = one registration, throwing listener stops the rest, hydrate notifies all).

## Runs
- `bun test tests/core/hint-mode`: 55 pass, 0 fail.
- `bun test`: 414 pass, 0 fail (8 files).
- `bun run typecheck`, `bun run lint`: clean. `bun run format:check`: clean (after Prettier on the two new test files).

## Findings
No library bugs. Behaviors pinned by tests that the owner may want to revisit (both already minor in code review):
1. minor, `src/core/hint-mode/hint-mode-store.ts:16`: `defaultMode` is not validated; test documents it.
2. minor, `hint-mode-store.ts:22,55`: Set-based listeners (same function twice = one registration) and a throwing
   listener stops later listeners and propagates out of `setMode`/`hydrate`. Tests document it; decide before the
   registry (stage 4) so both stores match.

## Manual check (owner)
Stage 3 has no UI, so the check runs in the terminal from the repo root.
1. `git checkout feature/hint-mode-store`.
2. `bun test tests/core/hint-mode` -> expect `55 pass, 0 fail`.
3. `bun test` -> expect `414 pass, 0 fail`.
4. `bun run typecheck && bun run lint && bun run format:check` -> no errors.
5. Real `localStorage` check (later with the React stage, or now in any browser console on a page that loads the
   built library): `localStorage.setItem("lanzate-shortcuts:hint-mode", "inline")`, create a store, confirm
   `getMode()` is `"bar"` before `hydrate()` and `"inline"` after. Set the value to `"garbage"` and confirm it stays
   `"bar"`. Call `setMode("disabled")` and confirm the key now holds `disabled`.
6. Private/blocked storage: in a browser with site data blocked (or a sandboxed iframe without `allow-same-origin`),
   `setMode("inline")` must not throw and `getMode()` returns `"inline"` until reload.
7. SSR: `bun -e 'import {createHintModeStore} from "./src/core"; const s=createHintModeStore(); console.log(s.getServerMode(), s.getMode())'`
   -> prints `bar bar` with no error (no `window`/`localStorage` in Bun).
Not covered by tests, deferred to React stages: hydration mismatch checks, visual hints, `⌘` on a real Mac,
non-US layouts, screen reader and mobile.
