# Stage 7 tests, round 1

Stage: React adapter, registration (`useShortcut`, `useShortcutScope`). Branch `feature/react-use-shortcut`.
Result: DONE. No library bugs found. Status set to `ready for manual QA`.

## Tests written

Helpers (shared by two or more files; types in `tests/helpers/types/`):
- `tests/helpers/track-registry.ts` (`makeTracked`, `disposeTracked`): isolated registries that every test disposes.
- `tests/helpers/count-notifications.ts`: counts registry notifications.
- `tests/helpers/shortcut-probes.tsx`: `Shortcut` and `ScopeProbe` components that call the hooks.
- `tests/helpers/error-boundary.tsx`: error boundary (a class, with a scoped `eslint-disable` because React boundaries cannot be functions).

DOM files (`beforeAll(setupDom)`, `afterAll(cleanupDom)`, `resetListenerState` before and after each test, Testing Library `cleanup`, real `KeyboardEvent`s on `document`):

- `tests/react/use-shortcut.test.tsx` (15): registers on mount and the handler runs once; handler gets event and entry;
  unmount removes the entry and the keydown listener; default registry without a provider; unmount between two presses;
  a handler that unmounts its own component finishes; two React roots share one listener and unmounting one keeps the
  other; StrictMode leaves one entry and one net listener (default registry and under a provider); registration notifies
  once (no-op update adds nothing); inline handler each render does not re-register or notify; handler sees latest
  props and state; new handler replaces old; `enabled: false` leaves no active entry and toggling keeps the same entry.
- `tests/react/use-shortcut-options.test.tsx` (18): label, enabled, enableInInputs, preventDefault, allowRepeat,
  ignoreWhenFocusWithin each keep the id, notify once for a real change and not for the same value; option removed
  resets to default; first registration already has every option; `ignoreWhenFocusWithin` by value (fresh arrays,
  `".x"` vs `[".x"]`, real DOM check of the selector); keys, scope and matchBy change gives new id and higher order with
  one entry; new keys are what fires; invalid keys (`"mod+,"`, `"g i"`) reach the error boundary as
  `ShortcutParseError` with nothing registered; valid to invalid keys removes the old entry.
- `tests/react/use-shortcut-order.test.tsx` (7): parent beats child; later sibling beats earlier; keys change away and
  back flips the winner; scope change re-registers with a higher order; passive-effect window pinned (layout-effect
  keydown on mount reaches nobody; layout-effect keydown after a state change sees the previous handler); throwing
  subscriber leaves a ghost entry, including after unmount (pinned, spec 4.11).
- `tests/react/use-shortcut-scope.test.tsx` (12): push on mount and pop on unmount; no push or notification on
  re-render; `active` toggles push/pop with one notification each; scope id change; StrictMode balanced; default
  registry; nested scopes and inner wins; exclusive modal blocks page shortcuts and restores them on close (with and
  without StrictMode); toggling `exclusive` on a live scope.
- `tests/react/use-shortcut-registries.test.tsx` (4): two providers keep entries and scopes apart; same combination in
  two registries, first attached wins; an exclusive scope in one registry does not block the other; swapping the registry
  moves entry and scope, one net listener.

No-DOM file:
- `tests/react/use-shortcut-ssr.test.tsx` (6): no `document` or `window`; `renderToString` registers nothing and pushes
  no scope (provided and default registry, no listener attached); handler never runs; invalid keys do not throw on the
  server; a subprocess with throwing `document` and `window` getters imports and renders both hooks.

File sizes (after prettier): 305, 288, 182, 185, 110, 95 lines. `use-shortcut.test.tsx` is five lines over the 300 target.

## Runs

- `bun test tests/react`: 77 pass, 0 fail.
- `bun test` (twice): 674 pass, 9 skip (dist tests, `dist/` was absent), 0 fail.
- `bun test --randomize --seed 1 | 7 | 12345`: 674 pass, 0 fail each.
- `bun run typecheck`: clean (first run caught missing `override` in the error boundary helper; fixed in the test helper).
- `bun run lint`: clean. `bun run format:check`: clean.
- `bun run build`, `bun run check:package` (publint, attw, all green), `bun run test:dist` (7 pass).
- `bun test` after build: 681 pass, 0 skip, 0 fail. `dist/` is ignored by git and was left in place.

## Findings

None blocking or important. Notes:
1. minor, `tests/react/use-shortcut.test.tsx`: 305 lines, a little over the 300 target. Proposal: split if it grows.
2. note, `src/react/use-shortcut.ts:37-40`: the passive-effect window from code review finding 1 is pinned as current
   behavior by two tests in `use-shortcut-order.test.tsx`; if the refs move to a layout effect those two tests must change.
3. note, spec 4.11 says the hint store "behaves the same" with a throwing subscriber; still not checked (stage 8).

## Manual check (owner)

Run from the repo root. Do not start a dev server for these.

1. `bun test` then `bun run typecheck`, `bun run lint`, `bun run format:check`, `bun run build`,
   `bun run check:package`, `bun run test:dist`: all pass.
2. `bun test tests/react`: 77 tests pass.
3. Read `tests/react/use-shortcut-order.test.tsx` "passive-effect window" and confirm you accept pinning that behavior
   (a keydown fired from a layout effect sees the previous handler). Decide whether the README should mention it.
4. In a scratch React file outside the repo (not committed), importing from the built `lanzate-shortcuts/react`, mount
   `useShortcut("mod+k", ...)`; this and the remaining browser checks are postponed to stage 8 together with the other
   postponed browser checks (real Mac `⌘K`, non-US layouts, IME, AltGr, Option+E, real `localStorage`, blocked storage).
   Stage 8 also adds the visual hints, the three hint modes, screen reader announcement and mobile, which do not exist yet.
5. Stage 8 browser steps for registration, to run on the scratch page: press the key and confirm it fires once;
   unmount the component (button) and confirm it stops; open a scratch modal using
   `useShortcutScope("modal", { exclusive: true })` and confirm the page shortcut stops while it is open and returns on
   close; run the page under `<StrictMode>` in development and confirm one press fires the handler once; type in an
   `<input>` and confirm the shortcut does not fire unless `enableInInputs` is set.
