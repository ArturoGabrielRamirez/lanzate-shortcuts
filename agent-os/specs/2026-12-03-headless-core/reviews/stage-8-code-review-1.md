# Stage 8 code review, round 1

Stage: React adapter, state hooks (`useShortcuts`, `useHintMode`, `usePlatform`) and docs. Branch `feature/react-state-hooks`.
Result: DONE (five minor findings, no blocking or important ones). Status set to `in tests`.

## Verification
- `bun run typecheck`, `bun run lint`, `bun run format:check`, `bun test` (681 pass), `bun run build`,
  `bun run check:package` (publint, attw node16 and bundler all green) and `bun test tests/dist` (7 pass): all green.
- Scratch tests outside the repo (happy-dom, Testing Library, `react-dom/server`, `hydrateRoot`, StrictMode), 19 cases, all pass:
  - `useShortcuts`: default `activeOnly: true`; `{ activeOnly: false }` lists disabled and unreachable entries; the
    array is `registry.getActiveShortcuts()` itself and keeps its identity across unrelated re-renders; it updates on
    register, unregister, `update({ enabled })`, scope push/pop and an exclusive scope; switching `activeOnly` at runtime
    causes no loop; the server snapshot is one frozen empty array (same instance across two `renderToString` calls);
    `renderToString` plus `hydrateRoot` ends with the real list and no recoverable error; `useShortcut` and
    `useShortcuts` in one StrictMode tree agree (no tearing, no render loop).
  - `useHintMode`: server and hydration render print `bar` with `inline` stored, and `hydrate()` is not called on the
    server; after `hydrateRoot` the stored value shows and `hydrate()` ran once; `createRoot` also renders the default
    first and then the stored value; `setMode` persists, re-renders and keeps two components in sync; the tuple is the
    same instance across unrelated re-renders; an invalid mode throws; a storage whose `get` and `set` throw leaves
    `bar` and lets `setMode("inline")` work in memory; StrictMode keeps the stored value (second `hydrate()` is a
    no-op); swapping the registry swaps the mode both ways; a custom `defaultMode` is what the server prints.
  - `usePlatform`: with a `platform: "mac"` registry, `renderToString` prints `Ctrl`, `hydrateRoot` gets no recoverable
    error and then shows the Mac output; the same with a stubbed `navigator.platform = "MacIntel"` and no `platform`
    option; with `createRoot` the first render is already `"mac"` (see finding 2).
  - Server render with `window` and `document` removed works for all three hooks (no DOM access during render).
- Important test-tooling note (for the tester): in this setup (Bun, React 19, happy-dom) a `console.error` spy does not
  see hydration mismatches. React reports recoverable errors through the global `reportError`, and Bun's `reportError`
  does not call `console.error`. I confirmed it with a deliberate text mismatch: `onRecoverableError` fired, the spy
  got 0 calls. Hydration tests must pass `hydrateRoot(container, ui, { onRecoverableError })` and assert the collector
  stays empty. A spy-only test would pass even with a broken hook. Spec section 10 says "with a `console.error` spy";
  see finding 4.
- React 18.2: only `useCallback`, `useEffect`, `useMemo`, `useSyncExternalStore` are used. I bundled `dist/react` and
  `dist/core` and ran SSR plus `hydrateRoot` under `react@18.2.0` and `react-dom@18.2.0`: server HTML
  `<i>barother0</i>`, after hydration `barmac1`, no recoverable error.
- Snapshot caching: `getSnapshot` returns `registry.getActiveShortcuts()` / `getShortcuts()`, which are cached per
  `version`; the server snapshot is a module constant; `getMode` returns the closure variable; the platform snapshot is
  a memoized string. `registry.subscribe`, `registry.getPlatform`, `store.getMode`, `store.getServerMode` and
  `store.subscribe` do not use `this`, so passing them unbound is safe. No unstable-snapshot loop is possible.
- Memoized tuple: `useMemo(() => [mode, store.setMode], [mode, store])`; `setMode` is a closure function, stable per
  store.
- Layout and conventions: one concept per file; types in `src/react/types/`, constants in `src/react/constants/`; logic
  files hold only functions (the two small private helpers in `use-platform.ts` are functions); no classes; no
  Next or `next-intl`; no core file imports React; file sizes 4 to 24 lines. `dist/react/index.js` still starts with
  `"use client"`, `dist/core` does not.
- Public exports: README lists 44 names; I extracted the names from `src/core/index.ts` plus `src/react/index.ts` and
  diffed them: identical, in both languages. The built `.d.ts` export lines match too.
- README examples: every code block (register, scope with exclusive modal, `createShortcutRegistry` plus
  `ShortcutProvider` with `resolveLabel` and `warnings`, and the option names `hintMode.storageKey`,
  `hintMode.storage`, `platform`, `matchBy`, `ignoreWhenFocusWithin`, `allowRepeat`) compiles with the repo tsconfig
  (strict, `exactOptionalPropertyTypes`) against `lanzate-shortcuts` and `lanzate-shortcuts/react` mapped to `src`.
  Behavior claims checked by running them: `"escape"`, `"!"`, `"?"`, `"shift+/"` register; `"g i"` and
  `"mod+,"` throw with the `comma` hint; `"?"` with `matchBy: "code"` throws; `"alt+k"` with `matchBy: "code"`
  registers; `"!"` fires on a US `Shift+1` event and `"shift+1"` does not; the text-like input type list in the README
  equals `NON_TEXT_INPUT_TYPES`; `Platform` is `"mac" | "other"`.
- README as a document: English and Spanish have the same structure and content; the Spanish is natural (voseo, same
  as the earlier text), technical terms (`scope`, `handler`, `provider`, `retargeting`) are kept in English, which is
  normal. Nothing claims visual components, themes or an npm release (the status block and "Planned for 0.1.0" say
  so). The default registry is stated as not configurable, with the five options that need a provider. Only generic
  labels ("Open search", "Save draft", "Close").
- Privacy (audit template section 10): nothing from Lanzate beyond the brand and the package name; no internal routes,
  table or model names, prices, customers, personal data, keys or URLs; demo labels are invented. Search of the diff for
  those terms found only `lanzate-shortcuts` and the "Made by Lanzate" badge/footer.
- `test-writing.md` class rule: accurate. `eslint.config.js` has a global `no-restricted-syntax` rule for
  `ClassDeclaration, ClassExpression` (not limited to `src/core`), and the only class in `tests/` is
  `tests/helpers/error-boundary.tsx`, which carries `// eslint-disable-next-line no-restricted-syntax` and a comment
  saying why.
- Semver: additive only. New public exports from `lanzate-shortcuts/react`: `useShortcuts`, `useHintMode`,
  `usePlatform` and the types `UseShortcutsOptions`, `UseHintModeResult`. No change to the core entry, CSS variables,
  `data-*` or `ls-*`. No `CHANGELOG.md` exists yet (package is `0.0.0`, private), so nothing to update.
- The spec's 4.11 paragraph about a throwing subscriber was checked against `hint-mode-store.ts`: state is committed
  first, listeners run from a copy, a throwing listener stops the later ones and the error propagates, the mode stays.
  The new text is accurate.

## Judgement: `usePlatform` in a client-only root
With `createRoot` (no server markup), `useSyncExternalStore` skips the server snapshot, so the first render already shows
the real platform (verified: first value `"mac"`). I judge this acceptable and correct: the server snapshot exists to
match server markup, and a client-only root has none, so printing `Ctrl` first and then flipping to `⌘` would only add a
flash. It matches spec 4.13 and the section 8 table, which both say "hydration render". It does not match the comment in
spec 3.2 ("first client render"), which is the sentence to fix. Proposed text for spec 3.2:

> `/** "other" on the server and in the hydration render; the registry's platform after hydration. A client-only root
> has no server markup to match, so it shows the registry's platform from the first render. */`

The same one-line note could go in the README "Server rendering" section.

## Findings
1. minor, `README.md:48-49` and `README.es.md:38-39`. "Hints and the help dialog read it from the registry" is in the
   present tense, but no hint component or help dialog exists yet (the status block says so). Same for
   `README.md:75` ("`disabled` only hides hints"). Proposal: use "will read" (or "Hint components, planned for
   phase 3, read it") and "`disabled` is meant to hide hints only; it does not turn shortcuts off", in both languages.
2. minor, `README.md:79-84` and `README.es.md:68-72`. The "Server rendering" section says `usePlatform` returns `"other"`
   "on the server and in the hydration render", which is exact, but does not say that a client-only root shows the real
   platform at once. Proposal: add the sentence above (both languages).
3. minor, `README.md:107-109` and `README.es.md:96-98`. "Warnings are on unless `process.env.NODE_ENV` is
   `"production"`" is not exact: when there is no `process` at all (a browser build where the bundler did not replace
   the expression) the warnings stay off (`isDevelopment()` returns `false` in its `catch`). The next sentence about Vite
   covers it in practice. Proposal: "...unless it is `"production"` or `process` does not exist" (both languages).
4. minor, `agent-os/specs/2026-12-03-headless-core/spec.md`. Three stale or inexact spots:
   - section 3.2 comment on `usePlatform` ("first client render"), see the judgement above;
   - sections 3.2 ("Re-exported types from the React entry: none beyond its own props") and 3.4 (the React row of the
     exports table) do not list `UseShortcutScopeOptions`, `UseShortcutsOptions` and `UseHintModeResult`, which are
     exported and listed in the README. The "What changed during implementation" note records the additions, but the
     table is the semver contract. Proposal: add the three types to the 3.4 row and reword the 3.2 sentence;
   - section 10, stage 8 row: "a `hydrateRoot` test with a `console.error` spy" should read "with an
     `onRecoverableError` collector (a `console.error` spy alone does not see hydration errors under Bun)".
5. minor, process note, `spec.md` and `tasks.md`, `test-writing.md` (working copy). `git diff` warns that the
   working copies of these three files contain CRLF, while `.gitattributes` sets `eol=lf`. Git will normalize on commit,
   so nothing is published with CRLF, but the diffs show the warning. Proposal: save them with LF.

No blocking or important findings: the hooks are correct, SSR and hydration safe, React 18.2 compatible and match the
spec; the READMEs are accurate and in sync.

## Questions for the user
None.

## Files touched
- `agent-os/specs/2026-12-03-headless-core/tasks.md`: stage 8 `Status:` set from `in review` to `in tests` (checkboxes
  were already ticked and are verified).
- `agent-os/specs/2026-12-03-headless-core/reviews/stage-8-code-review-1.md`: this report.
- Scratch files only outside the repo (scratchpad). No library code, README or spec edits.
