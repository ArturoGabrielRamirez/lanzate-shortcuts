# Stage 5 tests, round 1

Branch `feature/document-listener` (uncommitted). Result: DONE. Stage 5 status set to `ready for manual QA`.

## Tests written

Opt-in DOM files use `beforeAll(setupDom)`, `afterAll(cleanupDom)` and a `resetListenerState` in `beforeEach` and `afterEach`
(disposes the default registry, clears the shared dispatcher set and removes the listener), so no file inherits registrations
left by another file in the same bun process. Real `KeyboardEvent`s are dispatched on `document.body`.

- `tests/core/registry/listener.test.ts` (12): no add before the first registration; first registration adds one; more shortcuts add
  nothing; two isolated registries plus the default registry share one listener; removed only on the last unregister; `dispose` detaches
  (and keeps the listener for another registry); register/unregister churn leaves one listener; churn with another registry attached keeps
  one dispatcher each; re-register after full detach works; stale target (attach, `cleanupDom`/`setupDom`, attach again: a real keydown on
  the new document runs the handler, old document got its `removeEventListener`); no document (store dispatcher, no throw) and the next
  attach adds the listener and both registries then receive events.
- `tests/core/registry/listener-dispatch.test.ts` (13): attach-order dispatch and stop at the first handled; non-matching registry lets the
  next run; dispatcher detached mid-event skipped; dispatcher attached mid-event waits for the next event; detach idempotent; `defaultPrevented`
  events skipped; `preventDefault` for a matched shortcut and not with `preventDefault: false`; unmatched key untouched; held key consumed
  with `preventDefault` and no handler; `allowRepeat`; `stopPropagation` on body keeps the event from the listener; event on `document`
  itself; handler error surfaces and the registry stays usable.
- `tests/core/registry/listener-hooks.test.ts` (4): attach/detach through the hooks; a second `onFirstRegister` replaces instead of doubling;
  `onEmpty` before any registration and repeated is a no-op; each hooks object detaches only its own dispatcher.
- `tests/core/registry/listener-no-dom.test.ts` (5, no `tests/dom.ts`): no `document`; importing `src/core` in a subprocess whose `document`
  getter throws reads no document and leaves the listener state undefined; register/unregister/dispose without document do not throw;
  default registry works without document; a registry adds one dispatcher and takes it back (size delta, because other files may leave
  dispatchers behind).
- Helpers (each used by two or more files): `tests/helpers/keydown.ts`, `tests/helpers/listener-state.ts`, `tests/helpers/spy-keydown.ts`.
  Each test file is under 300 lines.

## Runs

- `bun test` (3 runs): 597 pass, 0 fail (23 files); `core-env.test.ts` and `smoke.test.ts` pass.
- `bun test --randomize --seed=1..8`: 0 fail (after fixing my own no-DOM test, which wrongly assumed an empty dispatcher set).
- Explicit order no-dom, listener, core-env, smoke, dispatch, default-registry: 37 pass.
- `bun run typecheck`, `bun run lint`, `bun run format:check`: clean. `bun run build`: success.

## Findings

None blocking. Notes:
1. minor, `tests/` (existing core files): several older test files register on registries and never dispose, so the process-global
   dispatcher set is not empty when a new file starts. Stage 5 tests neutralize it with `resetListenerState`; later stages (React) should
   do the same or dispose their registries.
2. minor, spec 4.7 / `types/listener-state.ts`: the stale-target fix from code review finding 1 is present in `listener.ts` and now covered.
   The `target` field stays a documented deviation from spec 4.7 (code review finding 2).

## Manual check steps

Automated coverage is complete for this stage. A scratch page in a real browser is postponed to stage 8. Steps available now:

1. `bun test` three times, then `bun test --randomize --seed=3`: all green.
2. `bun test tests/core/registry/listener.test.ts tests/core/registry/listener-dispatch.test.ts` and read the names against the stage done criteria.
3. Optional script check (stage tasks.md manual check 2): in a DOM environment register `"escape"`, dispatch a `keydown` with key `Escape`,
   confirm the handler runs and `defaultPrevented` is true; unregister and confirm it no longer runs (same as the dispatch tests).

Postponed to stage 8 (real browser, scratch page), together with the browser checks postponed from stage 2:
- Mac: `⌘K` matches (`metaKey`), `Ctrl+K` does not.
- `?` on US, AZERTY and QWERTZ layouts (`event.key`, with and without Shift).
- IME composition: typing with an IME open does not fire shortcuts.
- AltGr (Windows, e.g. German or Polish layouts): AltGr combinations do not trigger Ctrl+Alt shortcuts.
- Stage 5 specific: one `keydown` listener on `document` (DevTools `getEventListeners(document)`), removed after the last unmount; a
  held key does not scroll/trigger the browser default for a matched shortcut.
