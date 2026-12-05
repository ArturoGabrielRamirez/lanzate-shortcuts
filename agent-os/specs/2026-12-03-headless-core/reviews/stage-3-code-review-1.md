# Stage 3 code review, round 1

Branch `feature/hint-mode-store`. Result: DONE (no blocking or important findings; stage moved to `in tests`).

Checks run: `bun run typecheck`, `bun run lint` clean; `bun test` 359 pass, 0 fail. Edge cases below were also run
with a scratch script outside the repo.

## Verified against spec 4.8
- First state is `defaultMode`; `getServerMode()` returns the constant default. `createLocalStorageAdapter()` is only
  created, never read, at store creation, so nothing is read during render or at import.
- `hydrate()` is idempotent (flag set before the read). Stored value applied and notified once; same-as-default value
  does not notify; null, garbage, non-string and throwing `get` keep the default.
- `setMode` with an invalid value throws a `TypeError` without touching state or storage; `hydrated = true` so a later
  `hydrate()` cannot overwrite the choice; throwing `set` is swallowed and the mode stays in memory; notifies only on
  change (setting the current value writes storage but does not notify).
- Unsubscribe during notification works (iterates a copy; state is already updated before notify).
- Local storage adapter reads `globalThis.localStorage` per call, inside try/catch (absent -> null/no-op; getter that
  throws -> null/no-op). Storage and key are swappable. Bare string stored, not JSON.
- Layout: types, constants and logic are in separate files, one concept per file, kebab-case; `StorageLike` is private
  and not exported. Largest file is 69 lines. No React, no classes, no globals at import, English only.
- Privacy: no Lanzate code, routes, names, prices or personal data; the storage key is generic.

## Public API additions (core barrel)
Values: `HINT_MODES`, `isHintMode`, `createLocalStorageAdapter`, `createMemoryStorage`, `createHintModeStore`.
Types: `HintMode`, `HintModeStorage`, `HintModeStoreOptions`, `HintModeStore`. All match spec 3.1/3.4. No breaking
change (additive). `CHANGELOG.md` does not exist yet, so nothing was added.

## Findings
1. minor, `src/core/hint-mode/hint-mode-store.ts:16`: `defaultMode` is not validated. A JS caller passing an invalid
   value gets it back from `getMode()`/`getServerMode()` (verified with `"zzz"`). Spec 4.8 does not require
   validation. Propose: optional, fall back to `DEFAULT_HINT_MODE` when `!isHintMode(options.defaultMode)`.
2. minor, `hint-mode-store.ts:55-60`: `listeners` is a `Set`, so subscribing the same function twice yields one
   registration and the first unsubscribe removes it for both. Same for a throwing listener, which stops the rest of
   the notification. Spec 4.10 only asks for the copy iteration, so this is acceptable; keep in mind for the registry
   (stage 4) so both stores behave the same.
3. minor (docs): tasks.md named `HINT_MODES`, `isHintMode` and the types under `hint-mode-store.ts`; the real layout is
   split per the convention. Updated tasks.md and added `## What changed during implementation` to spec.md.

## Documentation updated
- `tasks.md`: stage 3 checkboxes verified and annotated; Status set to `in tests`.
- `spec.md`: new `## What changed during implementation` section with one line.
- `plan.md`: nothing cited by this stage changed. `CHANGELOG.md`: not present.

## Tests
`tests/core/hint-mode/hint-mode-store.test.ts` does not exist yet (tester step). It should cover: default, hydrate
(valid, garbage, throwing, idempotent, no notify when equal), `setMode` before `hydrate`, invalid `setMode`, throwing
`set`, notification only on change, unsubscribe during notify, swappable storage and custom key, local adapter with a
stubbed and a throwing `globalThis.localStorage`, and no global access at import.
