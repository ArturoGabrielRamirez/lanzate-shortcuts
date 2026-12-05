# Stage 5 code review, round 1

Branch `feature/document-listener` (uncommitted). Result: WITH REMARKS (1 important, 2 minor). Stage stays `in review`.

Checks run: `bun run typecheck`, `bun run lint`, `bun run format:check` clean; `bun test` 563 pass, 0 fail (no stage 5
tests yet: tester's job). Behavior below verified with scratch scripts outside the repo (happy-dom through `tests/dom.ts`).

## Verified
- Import: no `document` access; `Symbol.for("lanzate-shortcuts/listener/v1")` is undefined after import (state is created lazily).
- One listener for many: three registries (two isolated plus the default) register, `addEventListener("keydown")` is called once.
  Attach on the first registration of any registry; the last registry emptying removes it (`removeEventListener` once, `target` back to `undefined`).
  `dispose` detaches (dispatcher count drops). StrictMode-style register/unregister/register/unregister/register on one registry
  with another already attached leaves one listener and one dispatcher for that registry (`attach` after `onEmpty` detach; `onFirstRegister` also calls `detach?.()` first, so no double entry).
- Attach order: dispatchers run in attach order and the first `true` stops the loop (A wins over default and B). A dispatcher detached
  mid-event by an earlier one is skipped (`dispatchers.has` check); one attached mid-event does not run for the current event.
  Detach is idempotent.
- `defaultPrevented` events are skipped (bubble phase listener on `document`). `stopPropagation()` on `body` keeps the event from reaching the
  listener (the intended bubble-phase behavior, T9).
- Repeat through the real listener: handler not run, `preventDefault` still called (`defaultPrevented` true); the next non-repeat event runs it.
- No document (SSR): `attach` stores the dispatcher, adds nothing, no throw. When `document` appears later, a registry that had registered
  before is NOT attached until some registry attaches again (matches spec 4.7: "the next `attach` call adds it").
- Exception in a handler: the error propagates out of the listener (reported as an uncaught error), and the next event works; registry state intact.
  Spec 4.6/section 9: "error surfaces from the listener; registry stays usable". A throwing registry always had the matching shortcut and so
  would have consumed the event anyway; later registries never see that event. A registry whose `dispatch` itself throws before consuming
  (not possible today, handlers run only after the winner is chosen) would stop the others; no change needed.
- Layout: new types in `registry/types/` (one per concept), key in `registry/constants/`, logic files hold only functions. Largest file `registry.ts` 170 lines; `listener.ts` 63. No classes, no React, English only.
- Public API: `src/core/index.ts` unchanged; `createRegistryWithHooks`, `attachDispatcher`, `createListenerHooks` stay internal. `onFirstRegister`
  gains a `dispatch` argument (internal type). `createShortcutRegistry` and the default registry both go through the hooks. `unregister` calls `onEmpty` before notifying subscribers (kept).
- Privacy: nothing from Lanzate; no routes, names, prices, data, keys or URLs.

## Findings

1. **important** `src/core/registry/listener.ts:37-48`, `types/listener-state.ts:10`: stale `target`. The `target` field is a deviation from spec 4.7 and
   it is unsafe when the global `document` is replaced while a dispatcher is still attached, which is exactly what tests do (`setupDom` /
   `cleanupDom` per file, one bun process; the default registry and the listener state are process-global and survive). Reproduced: register a
   shortcut, `cleanupDom()`, `setupDom()` (new `document`), create a new registry and register: `state.target` is still the OLD document, so
   `addToDocument` returns early, no listener is added to the new document, and a real `keydown` on the new document runs no handler
   (`state.target === document` is false). A single test file that leaks a registered shortcut (or the default registry holding one) breaks every later DOM test
   file, including the React stages. The same shape in a browser (iframe document swap) is rarer but identical.
   Propose: in `addToDocument`, when `state.target !== undefined && state.target !== document`, call `removeEventListener` on the old target inside try/catch, then
   add to the current `document` and update `target`. Do the same check on detach (detach from the recorded target, which already works). Add a test: attach, replace the DOM, attach again, expect the listener on the new document.
2. **minor** `types/listener-state.ts` and `agent-os/.../spec.md` 4.7: the stored shape is now `{ dispatchers, listener, target }`, not `{ dispatchers, listener }`. Two
   different installed versions that both use the `.../v1` key would read each other's state with the wrong shape (an older copy without `target` adds its own listener; two listeners result). Same-code copies (ESM and CJS of this version) share correctly. Since 0.1.0 is not published, it is acceptable: either update spec 4.7 to list `target` (done in "What changed during implementation"), or bump nothing now but never change the shape again without a `/v2` key. Proposal: keep, document.
3. **minor** `src/core/registry/listener.ts:17`: `event as KeyboardEvent` is a cast from `Event`; with the `Dispatcher` type taking `ShortcutKeyEvent` the cast to `KeyboardEvent` is only needed if the listener type is `(event: Event)`. Typing `listener` as `(event: KeyboardEvent) => void` in `ListenerState` (assignable to the `addEventListener("keydown", ...)` overload) would remove the cast. Optional.

## Documentation updated
- `tasks.md`: checkboxes verified; status stays `in review` (finding 1 open).
- `spec.md`: "What changed during implementation" has the stage 5 line (split files, `dispatch` argument, extra `target` field).
- No `CHANGELOG.md` yet; no public API change.
