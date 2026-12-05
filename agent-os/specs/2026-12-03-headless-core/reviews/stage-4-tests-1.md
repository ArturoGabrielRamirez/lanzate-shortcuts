# Stage 4 tests, round 1

Branch `feature/shortcut-registry` (uncommitted). Result: DONE, no library bugs found. Stage 4 status set to
`ready for manual QA`.

## Tests written (all under `tests/core/registry/`, no DOM, events from `tests/helpers/key-event.ts`)

| File | Cases |
|---|---|
| `registry-register.test.ts`, `registry-update.test.ts`, `registry-subscribe.test.ts`, `registry-dispose.test.ts` | register defaults, ids, optional label; unregister idempotent; invalid keys / empty scope / non-function handler throw and leave nothing; `matchBy: "code"` on `?` throws; previous registration wins after the winner is unregistered; `update` (keeps id and order, new entry object, no-op notifies nothing, handler-only swap, `undefined` resets, absent key keeps, invalid scope, `matchBy` change asserted, stale handle); frozen and stable snapshots; `subscribe` (every mutation, not hint mode, Set semantics, unsubscribe during notify, consistent state); handler unregisters others and itself, registers and pushes a scope, throwing handler; throwing `onWarning` does not break register or update; `getLabel` / `resolveLabel`, `getPlatform`, `mod` per platform, per-registry `hintMode`; `dispose` and reuse, stale handles and pops |
| `dispatch.test.ts` | true/false result, disabled, highest order wins, update keeps order, key vs code same letter, AZERTY key vs code, IME; `preventDefault` default, before handler, opt-out, not for unmatched; repeat consumed (default, opt-out, `allowRepeat`, unmatched not consumed, no fall-through); focus (text input, `enableInInputs`, textarea/select/contenteditable, checkbox, fall-through when higher is blocked, `ignoreWhenFocusWithin`, invalid selector warned once, non-element target, shadow DOM `composedPath`) |
| `scope-stack.test.ts` | implicit global, nested order, inactive scope, fall-through, same key in different scopes, same id twice, idempotent pop, global unpoppable, empty id throws, frozen stable `getActiveScopes`; exclusive: with match, without match (false, no preventDefault), pop restores, not on top, topmost exclusive wins, StrictMode order with late double pop, push1/push2/pop1/pop2/pop2, no duplicates |
| `conflicts.test.ts` | exact warning text with both ids, unlabeled named by keys, last wins, three entries give three pairs, no repeat on disable/enable, new pair after unregister, different scopes, disabled, `?` vs `shift+?`; `mod` = `ctrl` on other and `meta` on mac only; key vs code no warning; `update({matchBy})`, `update({enabled:true})`, `enabled: undefined`, scope move; `warnings` false / true / console prefix / sink |
| `active-shortcuts.test.ts` | order, unreachable, disabled, shadowing across and inside scopes, exclusive (also not on top), `matchBy`, mac `mod` vs `meta`, unlabeled; coverage rule (four combinations plus same scope); frozen and stable snapshots, invalidation |
| `dev-detection.test.ts` | `isDevelopment` for development, test, other, production, unset, `process` removed, `process` without `env`; `warnings: "auto"` per environment, forced true/false, read at warning time. Globals restored in `afterEach` |
| `default-registry.test.ts` | same object across calls, `Symbol.for("lanzate-shortcuts/default-registry/v1")` property non-configurable, non-writable, non-enumerable, cannot be replaced or deleted, works with defaults |
| `registry-hooks.test.ts` | `createRegistryWithHooks`: `onFirstRegister` on 0 to 1 only, `onEmpty` on 1 to 0 only, failed register fires nothing, dispose once / not when empty, reuse, `onEmpty` before subscribers, hooks optional |

Helpers added: `tests/helpers/press.ts` (letter key press), `tests/helpers/collecting-registry.ts` with its type in
`tests/helpers/types/collecting-registry.ts` (used by four files). The fake DOM element is local to `dispatch.test.ts`.

## Runs
- `bun test tests/core/registry`: 150 pass, 0 fail (8 files).
- `bun test`: 563 pass, 0 fail (16 files), including `core-env.test.ts` and `smoke.test.ts`.
- `bun run typecheck`, `bun run lint`, `bun run format:check`: clean.
- `bun run build` and `bun run check:package`: pass.

## Findings
1. minor (no test change): `registry-register.test.ts`, `registry-update.test.ts`, `registry-subscribe.test.ts`, `registry-dispose.test.ts` is 522 lines, over the 200 to 300 guide. It covers one source file with
   several concerns; it could be split (`update`, `subscribe`, `dispose`) if the owner prefers. Not blocking.
2. minor, `src/core/registry/registry.ts:94-97` (code review findings 1 and 2, still open by design): a throwing
   `onFirstRegister` / `onEmpty` hook or a throwing subscriber makes `register` throw after the entry is stored. A throwing
   `onWarning` is already swallowed by `emit` in `warnings.ts` and is covered by tests. No test pins the hook or subscriber
   behavior, because the owner has not decided it (stage 7 question).
3. minor: `Warner.warn` still has no caller (review finding 4), so it has no test.

No bug in library code was found; no test was bent to pass.

## Manual check (owner)
Run from the repo root. Do not start a dev server in the repo.

1. `bun test tests/core/registry` is green; `bun test` is green.
2. Scratch script (outside the repo, importing `src/core`): `createShortcutRegistry({ warnings: true })`, register
   `"mod+k"` twice in `global` with labels "Open search" and "Search". Exactly one line prints:
   `[lanzate-shortcuts] "mod+k" in scope "global" is registered twice: "Open search" (#1) and "Search" (#2). The last one registered wins.`
3. Same script with `warnings: false`: nothing prints.
4. Modal: register `"a"` in global, `pushScope("modal", { exclusive: true })`, call `registry.dispatch(...)` with a plain
   `{ key: "a", code: "KeyA", ... }` event: returns `false`; pop the scope: returns `true`.
5. Postponed item, dev detection in bundlers (do it once, nothing is committed):
   a. Scratch Vite app: `bun create vite scratch-vite --template react-ts`, `bun add ../lanzate-shortcuts` (after
      `bun run build`) or import the built `dist/core/index.js`. In `main.tsx` call
      `createShortcutRegistry()` with default options and register two clashing shortcuts (for example `"mod+k"` twice).
      Run `bun run dev`, open the console: the duplicate warning must appear.
      Then `bun run build && bun run preview`: the console must show no warning.
   b. Scratch Next app: `bunx create-next-app scratch-next`, same registration in a client component (in an effect).
      `bun run dev`: warning in the browser console. `bun run build && bun run start`: no warning.
   c. If the warning is silent in dev or still shows in production, report it as a finding (spec 4.9 relies on the bundler
      replacing the literal `process.env.NODE_ENV`).
   d. Delete the scratch apps afterwards.
6. Not applicable at this stage (no UI, no document listener): Mac `⌘` keyboard, non-US layout in a browser, screen
   reader and mobile are checked in stages 5 to 9; the layout logic itself is covered by the AZERTY and code/key tests.
