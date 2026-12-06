# Headless core: tasks

Spec: `spec.md` (revision after plan review 1). Each stage is a candidate PR into `dev` (flow `feature/* -> dev -> main`),
leaves the library building and tests green, and ships a small, ordered set of Conventional Commits. Stages 1 to 5 are
core only (no React); 6 to 8 are the adapter and the build proof.

Common checks for every stage: `bun test`, `bun run typecheck`, `bun run lint`; plus `bun run build` and
`bun run check:package` when the stage changes the barrels (run them at least from stage 6). `tests/core-env.test.ts`
and `tests/smoke.test.ts` must keep passing, so every DOM test calls `setupDom` in `beforeAll` and `cleanupDom` in `afterAll`.

Every export in spec 3.4 is public from `0.1.0`: a barrel change in any stage is a public API change and is flagged in
that stage's review.

Owner decisions already recorded (✅): Q1 (shifted symbols, no position fallback), Q2 (exclusive scopes), Q4 (text-like
inputs only), public exposure of everything in 3.4, and, answered 2026-12-04, T19, Q3, Q5 and Q6. No question is pending
(spec section 11). A stage that depends on an unanswered question lists it under **Preconditions**; the implementer asks the
coordinator before starting instead of using the default silently.

## Stage 1: key strings (parse, normalize, display, ARIA)

Status: ready for manual QA
Branch: `feature/key-parser`
Depends on: none
Preconditions: none
Goal: turn a key string into a parsed, canonical shortcut and into display and ARIA text, with no DOM.

Tasks:

- [x] `src/core/keys/key-names.ts`: lookup functions only; the tables (canonical names including `plus` and `comma`, aliases, display labels, ARIA names, `event.key` and `event.code`, symbol-to-code for `matchBy: "code"` only) live in `src/core/keys/constants/` (`modifier-order.ts`, `modifier-aliases.ts`, `named-keys.ts`, `key-aliases.ts`, `symbol-codes.ts`, `function-key-pattern.ts`, `parse-error-name.ts`)
- [x] `src/core/keys/parse-keys.ts`: `parseKeys`, `isShortcutParseError`, internal builder function (an `Error` with `name`, no class); the `"mod+,"` message suggests `comma`
- [x] `src/core/keys/platform.ts`: `detectPlatform` (type `Platform` in `types/platform.ts`) (guards `navigator`, uses `||` between sources)
- [x] `src/core/keys/format-keys.ts`: `getKeyParts`, `formatShortcut`, `getAriaKeyShortcuts` (all take `FormatOptions`)
- [x] `src/core/keys/types/`: one file per type (`key-combo.ts`, `parsed-shortcut.ts`, `shortcut-parse-error.ts`, `format-options.ts`, `platform.ts`, `navigator-like.ts`, `resolved-modifiers.ts`, `named-key.ts`, `modifier-name.ts`); private ones are not exported from the barrel
- [x] `src/core/index.ts`: export the above

Done criteria: every rejection in spec 4.1 throws a readable message; `mod` resolves only at format time; importing
the core touches no global; all option fields are typed `?: T | undefined`.

Stage tests: `tests/core/keys/parse-keys.test.ts`, `tests/core/keys/format-keys.test.ts` (no DOM).

Manual check:

1. `bun test tests/core` is green.
2. In `bun repl` or a scratch file: `parseKeys("Mod+Shift+K").normalized` is `"mod+shift+k"`; `parseKeys("g i")` throws
   a message mentioning sequences; `parseKeys("mod+,")` throws a message that suggests `comma`; `parseKeys("mod+comma")` works.
3. `formatShortcut("mod+k", { platform: "mac" })` is `⌘K`; with `"other"` it is `Ctrl+K`.

Commits:

- `feat(core): parse and normalize key strings`
- `feat(core): detect platform and format shortcuts for display`
- `feat(core): build aria-keyshortcuts strings`

## Stage 2: matching a key event and focus rules

Status: ready for manual QA
Branch: `feature/key-matcher`
Depends on: stage 1
Preconditions: Q1 (no position fallback, shifted-symbol rule) and Q4 (text-like inputs only) are answered ✅ by the
owner; implement them exactly as in spec 4.3 and 4.4. No pending question blocks this stage.
Goal: decide, for one event and one parsed shortcut, whether the keys match and whether focus allows it.

Tasks:

- [x] `src/core/keys/match-event.ts`: `ShortcutKeyEvent` type (no DOM types, `target: unknown`, optional `stopPropagation`), `matchesEvent(parsed, event, {platform, matchBy})` following spec 4.3 (IME, modifiers, AltGraph, shifted-symbol rule, key by `event.key`, key by `event.code`; no `event.code` use when matching by key; no Alt fallback; repeat is **not** handled here)
- [x] `src/core/keys/focus.ts`: `isEditableTarget(event)`, `isInsideSelector(event, selectors, onInvalid)` following spec 4.4 (composed path, duck typing, text-like input types only)
- [x] `src/core/index.ts`: export `ShortcutKeyEvent` (the matcher and focus functions stay internal)
- [x] `tests/helpers/key-event.ts`: a small event factory (written together with the tests by `feature-tester`; not created yet, belongs to the tests step)

Done criteria: pure functions, no mutation, no `document` access except through `event`/element methods; `"?"` matches on
US, AZERTY and QWERTZ; `"shift+/"` does not match where `event.key` is `?`; `matchBy: "code"` rejects symbols outside
the position table with a clear message (the check lives in key parsing or registration, see spec 4.3 rule 6; the
function that maps keys to codes exposes it).

Stage tests: `tests/core/keys/match-event.test.ts` (no DOM), `tests/core/keys/focus.test.ts` (opt-in DOM). Cases in spec 10.

Manual check: none beyond `bun test`; no visible behavior yet.

Commits:

- `feat(core): match key events by key or physical code`
- `feat(core): handle IME and AltGraph when matching`
- `feat(core): skip shortcuts while typing or inside ignored containers`

## Stage 3: hint mode store and storage

Status: ready for manual QA
Branch: `feature/hint-mode-store`
Depends on: none (independent of stages 1 and 2; may merge in any order after the skeleton)
Preconditions: none
Goal: a persisted, SSR-safe store for `bar | inline | disabled` with swappable storage.

Tasks:

- [x] `src/core/hint-mode/hint-mode-store.ts`: `createHintModeStore` (spec 4.8); `HINT_MODES` lives in `constants/hint-modes.ts` (also `default-hint-mode.ts`, `default-storage-key.ts`), `isHintMode` in `is-hint-mode.ts`, and `HintMode`, `HintModeStore`, `HintModeStoreOptions` in `types/`
- [x] `src/core/hint-mode/hint-mode-storage.ts`: `createLocalStorageAdapter`, `createMemoryStorage` (`HintModeStorage` in `types/hint-mode-storage.ts`; private `StorageLike` in `types/storage-like.ts`)
- [x] `src/core/index.ts`: export the above

Done criteria: first state is always the default; `hydrate()` idempotent; a thrown storage never propagates.

Stage tests: `tests/core/hint-mode/hint-mode-store.test.ts` (no DOM; local storage adapter tested with a stubbed `globalThis.localStorage`).

Manual check: `bun test tests/core/hint-mode/hint-mode-store.test.ts` is green.

Commits:

- `feat(core): add swappable hint mode storage`
- `feat(core): add the hint mode store with after-mount hydration`

## Stage 4: registry, scope stack, exclusive scopes and conflicts

Status: ready for manual QA
Branch: `feature/shortcut-registry`
Depends on: stages 1, 2 and 3
Preconditions: none pending. Q2 (exclusive scopes), Q3 (dev detection form) and Q6 (optional `label`) are answered ✅ by
the owner (Q3 and Q6 on 2026-12-04).
Goal: register shortcuts, resolve scopes (including modals) and conflicts, list active shortcuts and subscribe, and
dispatch an event, with no DOM listener yet.

Tasks:

- [x] `src/core/registry/warnings.ts`: `ShortcutWarning`, `isDevelopment` (literal `process.env.NODE_ENV` in try/catch with a module-local `declare const process`, no optional chaining), `createWarner(options)` with de-duplication (spec 4.9)
- [x] `src/core/registry/scope-stack.ts`: token-based push/pop, `GLOBAL_SCOPE`, `exclusive`, reachable-scope walk (spec 4.6)
- [x] `src/core/registry/conflicts.ts`: resolved-signature comparison (with `matchBy`), pair de-duplication, warning text (spec 4.5)
- [x] `src/core/registry/active-shortcuts.ts`: reachable, shadowing and coverage rules for `getActiveShortcuts` (spec 4.10)
- [x] `src/core/registry/registry.ts`: `createShortcutRegistry`, entries (with `ignoreWhenFocusWithin`, `preventDefault`, `allowRepeat`), `ShortcutHandle.update` (no-op when nothing changes, `undefined` resets to default), cached snapshots, `subscribe`, `dispatch` (repeat consumed without running the handler), `getLabel`, `getPlatform`, `hintMode`, `dispose`; keep the file under about 300 lines
- [x] `src/core/registry/default-registry.ts`: `getDefaultShortcutRegistry` stored on `globalThis[Symbol.for("lanzate-shortcuts/default-registry/v1")]`; the doc comment says it cannot be configured
- [x] `src/core/index.ts`: export the registry API and types (`ShortcutRegistry` with `dispatch`, `ShortcutPatch`, `GLOBAL_SCOPE`, `PushScopeOptions`, ...)

Notes from the stage 2 review:

- `register` must call `assertMatchableByCode` (`src/core/keys/assert-matchable-by-code.ts`) when `matchBy` is `"code"`, so symbols outside the position table throw at registration time. Add a test.
- Invalid-selector warnings (`ignoreWhenFocusWithin`, from `isInsideSelector`'s `onInvalid`) are reported on every event; `createWarner` must de-duplicate them by selector. Add a test.

Done criteria: `dispatch` implements fall-through, last-registered-wins, exclusive scopes, repeat consumption and focus
rules; snapshots are referentially stable between mutations; `getActiveShortcuts` lists neither shadowed nor
unreachable entries; registry is attachable to a listener through an internal `onFirstRegister` / `onEmpty` hook
(unused until stage 5).

Stage tests: `tests/core/registry/registry-register.test.ts`, `registry-update.test.ts`, `registry-subscribe.test.ts`, `registry-dispose.test.ts`, `tests/core/registry/scope-stack.test.ts`, `tests/core/registry/active-shortcuts.test.ts`,
`tests/core/registry/dev-detection.test.ts` (no DOM, events are plain objects). Cases in spec 10.

Manual check:

1. `bun test tests/core` is green.
2. Scratch script: register two `"mod+k"` shortcuts in one scope with `warnings: true`; exactly one warning names both.
3. Same script with `warnings: false` prints nothing.
4. Dev detection in a bundler (not committed): in a scratch Vite app and a scratch Next app, import the built
   `dist/core` (or the source through the bundler), register two clashing shortcuts with default options, and confirm
   the warning shows in `dev` and is absent in the production build. If it is silent in dev, report it as a finding.

Commits:

- `feat(core): add dev-only warnings that work with bundler replacement`
- `feat(core): add the scope stack with fall-through and exclusive scopes`
- `feat(core): add the shortcut registry with conflict resolution`
- `feat(core): list only the shortcuts that can fire`
- `feat(core): add the default registry`

## Stage 5: shared document listener

Status: ready for manual QA
Branch: `feature/document-listener`
Depends on: stage 4
Preconditions: none
Goal: one `keydown` listener per page that feeds every registry, attached only when needed.

Tasks:

- [x] `src/core/registry/listener.ts`: `attachDispatcher` / detach, global state under `Symbol.for("lanzate-shortcuts/listener/v1")`, `defaultPrevented` skip, attach-order dispatch (spec 4.7)
- [x] `src/core/registry/registry.ts`: call attach on first registration and detach on last unregister and on `dispose`
- Note (stage 4 review): both `createShortcutRegistry` and the default registry must go through `createRegistryWithHooks` with the listener's attach/detach hooks. `unregister` calls `onEmpty` before notifying subscribers.
- [x] `src/core/index.ts`: nothing new is public in this stage

Done criteria: no `document` access at import; two registries share one listener; removing the last shortcut removes
the listener; behavior without `document` is a no-op; a held key does not re-trigger the browser default for a matched
shortcut.

Stage tests: `tests/core/registry/listener.test.ts` (opt-in DOM; counts `addEventListener`/`removeEventListener` calls; real `KeyboardEvent`s).

Manual check:

1. `bun test` is green.
2. Scratch page or script with DOM: register `"escape"`, dispatch a real `keydown`, confirm the handler runs and
   `defaultPrevented` is true; unregister and confirm it no longer runs.

Commits:

- `feat(core): add the shared document keydown listener`
- `feat(core): attach registries to the listener on first registration`

## Stage 6: React foundation and the shared-core build proof

Status: ready for manual QA
Branch: `feature/react-registry-context`
Depends on: stage 5
Preconditions: none. The tsup fallback is only taken if the dist-level test fails; the owner is told before it is
applied.
Goal: provider and registry hook in the react entry, and proof that the two bundles share one default registry and one
listener.

Tasks:

- [x] `src/react/registry-context.tsx`: `ShortcutProvider`, `ShortcutProviderProps`, `useShortcutRegistry`
- [x] `src/react/index.ts`: export the above
- [x] `package.json`: add script `"test:dist": "bun run build && bun test tests/dist"` (scripts only)
- [x] `tests/dist/shared-core.test.ts` (written with the stage tests): imports `dist/core` (ESM and CJS) and `dist/react`; asserts the react entry's default registry is the core's, that registries created from each entry attach **one** `keydown` listener, and that only the react bundle starts with `"use client"`; skips with a visible message when `dist/` is missing
- [ ] If and only if that test fails: apply the concrete fallback from spec section 5 in `tsup.config.ts` (esbuild plugin that marks `src/core` imports in the react config as external `lanzate-shortcuts`), then re-run the dist test, `bun run check:package` and inspect the `.d.ts`
- [x] Informal bundle size check of the core (gzip) noted in the review (about 8.1 KB gzip for `dist/core/index.js`)

Done criteria: dist-level test green; `bun run build` and `bun run check:package` clean; `"use client"` still on the
react bundle only.

Stage tests: `tests/dist/shared-core.test.ts`, `tests/react/registry-context.test.tsx` (opt-in DOM, Testing Library).

Manual check:

1. `bun run test:dist` is green.
2. `bun run check:package` is clean.
3. Read the top of `dist/react/index.js`: starts with `"use client"`; read `dist/core/index.js`: it does not.

Commits:

- `feat(react): add the shortcut provider and registry hook`
- `test: prove both entries share one default registry and one listener`
- `chore(build): share the core between entries` (only if the fallback was needed)

## Stage 7: React adapter, registration (`useShortcut`, `useShortcutScope`)

Status: ready for manual QA
Branch: `feature/react-use-shortcut`
Depends on: stage 6
Preconditions: Q5 (invalid `keys` in the hook) is answered ✅ by the owner (2026-12-04): the hook throws.
Goal: register shortcuts and scopes from components with correct cleanup.

Note (stage 4 review, finding 2), resolved: `useShortcut` adds no guard for a throwing subscriber leaving a ghost entry. The throw comes from user code in a subscriber, the same as the hint mode store. Documented as known behavior in spec 4.11.

Tasks:

- [x] `src/react/use-shortcut.ts`: effect-based registration, latest-handler ref, option updates, no notification for the first no-op update (spec 4.11)
- [x] `src/react/use-shortcut-scope.ts`: push/pop with `active` and `exclusive` (spec 4.12)
- [x] `src/react/index.ts`: export the above

Done criteria: StrictMode safe; unmount removes shortcut and scope; a new handler each render does not re-register;
a modal using `useShortcutScope("modal", { exclusive: true })` blocks page shortcuts; effect order and winner flips
behave as documented in 4.11.

Stage tests: `tests/react/use-shortcut.test.tsx` (opt-in DOM, Testing Library). Cases in spec 10 (stage 7).

Manual check:

1. `bun run build`, then `bun run check:package` is clean.
2. In a scratch React file (not committed), mount a component using `useShortcut("mod+k", ...)` and press the keys;
   confirm it fires, and does not fire after unmount. Open a scratch modal using an exclusive scope and confirm the
   page shortcut stops firing while it is open.

Commits:

- `feat(react): add useShortcut`
- `feat(react): add useShortcutScope with exclusive scopes`

## Stage 8: React adapter, state hooks (listing, hint mode, platform) and docs

Status: ready for manual QA
Branch: `feature/react-state-hooks`
Depends on: stage 7
Preconditions: none
Goal: hooks that components in phase 3 read from, proven SSR-safe and hydration-safe, and the README updated.

Tasks:

- [x] `src/react/use-shortcuts.ts`: `useShortcuts` with stable server snapshot (spec 4.13)
- [x] `src/react/use-hint-mode.ts`: `useHintMode` with after-mount `hydrate()`
- [x] `src/react/use-platform.ts`: `usePlatform`
- [x] `src/react/index.ts`: export the above
- [x] `README.md` and `README.es.md`: short "Core API" section: register, scopes (including exclusive modals), modes, SSR note, `warnings` note for Vite, **the default registry cannot be configured** (`resolveLabel`, `hintMode.storageKey`, `storage`, `warnings` and `platform` need `createShortcutRegistry` plus `ShortcutProvider`), the matching consequences (write `"?"` not `"shift+/"`, `matchBy: "code"` for position and for Alt on macOS), the text-like input rule, and the effect-order note; the list of public exports
- [x] README note (both languages): focus checks (`ignoreWhenFocusWithin`, editable-target detection) stop at a shadow root, so an editable host outside the shadow tree is not seen from inside it; `composedPath()[0]` covers the common retargeting case

Done criteria: `renderToString` output equals the first client render for mode and platform and `hydrateRoot` logs no
error; both READMEs updated and consistent.

Stage tests: `tests/react/use-shortcuts.test.tsx`, `use-hint-mode.test.tsx`, `use-platform.test.tsx`.

Manual check:

1. `bun test`, `bun run typecheck`, `bun run lint`, `bun run build`, `bun run check:package` all pass.
2. Read the README section in both languages; confirm the examples use generic labels only.
3. In a scratch SSR script, `renderToString` a component using `useHintMode` and confirm it prints `bar`, with the
   persisted value applied only after mount.
4. Browser checks postponed from stages 2 and 3 (they need the listener and the React hooks, so they run here, in a
   real browser):
   - Real `localStorage`: `localStorage.setItem("lanzate-shortcuts:hint-mode", "inline")`; `getMode()` is `"bar"` before
     `hydrate()` and `"inline"` after; with the value `"garbage"` it stays `"bar"`; `setMode("disabled")` writes `disabled`.
   - Blocked storage (site data blocked, or a sandboxed iframe without `allow-same-origin`): `setMode("inline")` does not
     throw and `getMode()` is `"inline"` until reload.
   - Mac keyboard: `⌘K` fires `"mod+k"`; Ctrl+K does not.
   - `?` on US, AZERTY and QWERTZ layouts fires `"?"`; on US `"shift+/"` does not fire; with `matchBy: "code"` shortcuts
     follow the key position instead of the keycap.
   - IME (Japanese or Chinese): composing text in an input does not fire shortcuts.
   - AltGr on Windows with a layout that has it (for example Spanish): AltGr+Q (`@`) fires `"@"`.
   - macOS Option+E: `"alt+e"` with `matchBy: "code"` fires; with the default `matchBy` it does not.

Commits:

- `feat(react): add useShortcuts, useHintMode and usePlatform`
- `docs: document the core API`

## Estimate

| Stage | Estimate (implementation + review + tests) |
|---|---|
| 1 key strings | 0.5 day |
| 2 matcher and focus | 1 day |
| 3 hint mode store | 0.5 day |
| 4 registry, scopes, active list | 1.5 days |
| 5 listener | 0.5 day |
| 6 React foundation and build proof | 1 day (add 0.5 day if the tsup fallback is needed) |
| 7 `useShortcut`, `useShortcutScope` | 1 day |
| 8 state hooks and docs | 1 day |
| **Total** | **about 7 days** (7.5 with the tsup fallback) |

Assumptions: one stage per session; the owner answered Q3, Q5, Q6 and T19 on 2026-12-04; the DOM
test environment (`happy-dom`) supports `closest`, `composedPath`, `hydrateRoot` and `contenteditable` well enough, with
workarounds noted in the tests when it does not; bundler checks of dev detection are done by hand in stage 4. Stages 1
and 3 can run in parallel or in either order.
