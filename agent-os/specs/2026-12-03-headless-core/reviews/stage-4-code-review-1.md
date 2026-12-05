# Stage 4 code review, round 1

Branch `feature/shortcut-registry` (uncommitted). Result: DONE (no blocking or important findings; stage moved to
`in tests`). Four minor findings.

Checks run: `bun run typecheck`, `bun run lint`, `bun run format:check` clean; `bun test` 414 pass, 0 fail (no stage 4
tests exist yet: they are the tester's job); `bun run build` and `bun run check:package` pass. Edge cases below were run
with scratch scripts outside the repo (plain-object events, no DOM).

## Verified against the spec
- Fall-through: a key with no match in the top scope reaches the scope below; an unmatched key returns `false`.
  Inside a scope the highest `order` wins; a higher entry that fails its focus rules falls through to the lower scope.
- Exclusive scopes: with a match the modal handler runs; without a match `dispatch` returns `false` and global does
  not fire; `getActiveScopes()` is `["modal"]`; an exclusive scope not on top still cuts what is below it; popping the
  exclusive scope restores the rest. Pop order push1, pop1, push2, pop1 (late), pop2, pop2 (StrictMode style) leaves
  the stack correct. Same id pushed twice and popped out of order is correct. `getActiveScopes()` has no duplicates.
- Conflicts: exact warning text `"ctrl+k" in scope "global" is registered twice: "Open search" (#1) and "Search" (#2).
  The last one registered wins.` plus the `[lanzate-shortcuts]` prefix on the default output. Unlabeled entries are
  named by `keys`. `mod+k` equals `ctrl+k` on "other" and `meta+k` on "mac". One warning per (scope, signature, pair);
  disable then re-enable does not repeat it. Different scopes and disabled entries do not conflict;
  `update({enabled:true})` and `update({matchBy})` that create a conflict warn once. `key` vs `code` for the same letter:
  no warning, highest `order` wins at dispatch. `warnings:false` is silent; `"auto"` warns in dev.
- `update`: `{}`, same label and a new handler alone notify nothing (handler is swapped); `undefined` resets to the
  default (label, scope, `ignoreWhenFocusWithin`); same selector list is a no-op; invalid scope throws and leaves the
  entry unchanged; `order` is kept; `matchBy: "code"` on `?` throws through `assertMatchableByCode`; update/unregister
  after unregister is a no-op; a failed `register` leaves nothing behind.
- Handlers: unregistering another shortcut and pushing a scope inside a handler is safe; a throwing handler leaves the
  registry usable; a held matched key calls `preventDefault` once without the handler, `allowRepeat` runs it, a held
  key that matches nothing is not consumed, `preventDefault:false` is respected on a repeat; `preventDefault` runs
  before the handler.
- Focus: text input blocks, `enableInInputs` fires; an invalid `ignoreWhenFocusWithin` selector is ignored (shortcut
  fires) and warned once across events.
- `getActiveShortcuts`: shadowed same-combination entries in lower scopes are hidden, exclusive hides lower scopes,
  coverage rule keeps the lower entry when the higher has `ignoreWhenFocusWithin` or when only the lower runs in inputs,
  disabled and unreachable-scope entries are absent, mac `mod+k` and `meta+k` collapse. Snapshots (`getShortcuts`,
  `getActiveShortcuts`, `getActiveScopes`) are frozen and the same instance until a mutation.
- Subscribe: fires on register, unregister, effective update and push/pop; same function twice is one subscription;
  unsubscribing during notification works (copy). `dispose` empties entries and stack, clears subscribers, calls
  `onEmpty` once only when there were entries, the registry is reusable afterwards (`onFirstRegister` again) and stale
  handles and pops are no-ops. `onFirstRegister` / `onEmpty` fire on the 0->1 and 1->0 transitions only.
- Default registry: one object across calls, stored under `Symbol.for("lanzate-shortcuts/default-registry/v1")`,
  `configurable:false, writable:false, enumerable:false`.
- `isDevelopment`: true for `development` and unset, false for `production`, false with `process` undefined and with
  `process` deleted; production and `warnings:undefined` is silent, `warnings:true` forces output. The expression is the
  literal `process.env.NODE_ENV`, not optional-chained; esbuild's define replaces it in a bundle of `warnings.ts`, and the
  built `dist/core/index.js` and `.cjs` keep the literal. The local `declare const process` does not reach the `.d.ts`.
- Core hygiene: no DOM types or globals (`document`, `window`, `KeyboardEvent`) in `src/core/registry`; no classes;
  nothing runs at import (`tests/core-env.test.ts` passes); no React.
- Layout: interfaces and types in `registry/types/` (one per concept), constants in `registry/constants/`, logic files
  hold functions only. Largest file `registry.ts` 162 lines; one responsibility per file. Private types
  (`DispatchContext`, `RegisteredShortcut`, `RegistryHooks`, `ScopeFrame`, `ScopeStack`, `Warner`...) are not exported
  from the barrel.
- Privacy: no Lanzate code, routes, names, prices, customers, keys or URLs; labels are generic.

## Public API additions (core barrel, all additive, `0.x`)
Values: `GLOBAL_SCOPE`, `createShortcutRegistry`, `getDefaultShortcutRegistry`.
Types: `ShortcutOptions`, `ShortcutHandler`, `ShortcutEntry`, `ShortcutHandle`, `ShortcutPatch`, `PushScopeOptions`,
`ShortcutWarning`, `ShortcutRegistryOptions`, `ShortcutRegistry`. Matches spec 3.1 and 3.4. `createRegistryWithHooks` is
internal and not exported. `MatchBy` is not exported by name but is inlined in the `.d.ts` as `"key" | "code"`, so the
types match the spec. Documented deviation: `subscribe` uses `Set` semantics (see finding 3). `CHANGELOG.md` does not
exist yet, so nothing was added.

## Findings
1. minor, `src/core/registry/registry.ts:66-82, 94-97`: `reportConflicts` (which calls the user's `onWarning`) and the
   `onFirstRegister` / `onEmpty` hooks run before `changed()` bumps `version`. If one of them throws, the entry is
   already stored but `getShortcuts()` stays stale and subscribers are not notified (scratch script: `onWarning` throws,
   second `register` throws, `getShortcuts().length` stays 1 while `dispatch` fires the new entry). Propose: bump the
   version (and notify) before warning, or wrap the warning call so a throwing sink cannot corrupt state.
2. minor, `registry.ts:60, 94-97`: a throwing subscriber makes `register` throw after the entry is stored, so the caller
   never receives the handle and cannot unregister it (in React, a ghost entry). Documented in the `subscribe`
   comment and in the spec "What changed" line as intentional parity with the hint mode store. Propose: keep for now;
   decide in stage 7 whether `useShortcut` needs to guard against it, or isolate listener errors here.
3. minor, spec drift: `ShortcutRegistry.subscribe` doc (`types/shortcut-registry.ts:26-30`) says `Set` semantics, which
   spec 4.10 does not mention. Already recorded under "What changed during implementation"; no action.
4. minor, `warnings.ts:36-38` / `types/warner.ts:3`: `Warner.warn` has no caller (only `warnOnce` is used), and
   `DEFAULT_EXCLUSIVE` sits in `constants/entry-defaults.ts` though it is a scope-push option. Neither is public.
   Propose: drop `warn` or keep it for stage 5, and move the constant only if it grows. Noted in spec "What changed".

Heads-up for stage 5 (not a finding): `default-registry.ts:17` and `createShortcutRegistry` build a registry without
hooks. Stage 5 must route both through `createRegistryWithHooks` with the listener's attach/detach, or the default
registry will never receive `keydown` events. `unregister` calls `onEmpty` before `changed()`; keep that order in mind
for the detach logic.

## Tests the tester should cover
Everything in spec section 10, row 4, plus: late double pop under StrictMode order, exclusive not on top, `update` with
`{}`/same values/handler-only (no notification), `undefined` resets, `matchBy` change calling `assertMatchableByCode`,
invalid selector warned once across events, throwing handler then a normal event, `dispose` + reuse + stale handles,
`onFirstRegister` / `onEmpty` transitions, `isDevelopment` with `NODE_ENV` development, production, unset and `process`
removed, default registry identity and non-configurable property. Consider tests for findings 1 and 2 once decided.

## Documentation updated
- `tasks.md`: stage 4 checkboxes verified (all ticked and correct); Status set to `in tests`.
- `spec.md`: one line added to `## What changed during implementation` (findings 4).
- `plan.md`: nothing in it is closed by this stage. `CHANGELOG.md` does not exist yet.
