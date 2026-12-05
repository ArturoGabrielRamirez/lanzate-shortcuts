# Stage 7 code review, round 1

Stage: React adapter, registration (`useShortcut`, `useShortcutScope`). Branch `feature/react-use-shortcut`.
Result: DONE (two minor findings, no blocking or important ones). Status set to `in tests`.

## Verification
- `bun run typecheck`, `bun run lint`, `bun test` (620 pass), `bun run build`, `bun run check:package`: all green.
- Scratch tests (happy-dom, Testing Library, StrictMode, react-dom/server), kept outside the repo, 14 cases, all pass:
  mount/unmount removes entry and keydown listener; StrictMode leaves one entry and net one listener; an inline handler
  each render and state changes do not re-register or notify (subscriber count unchanged); the handler sees the latest
  state; label/enabled/enableInInputs/preventDefault/allowRepeat/ignoreWhenFocusWithin go through `update` (same id,
  one notification per real change); `ignoreWhenFocusWithin` `".z"` vs `[".z"]` and fresh array literals cause no
  notification; keys, scope and matchBy changes re-register (new id, still one entry); `enabled: false` leaves no
  active entry; invalid keys throw from the effect, the error boundary sees the `ShortcutParseError` message and nothing
  stays registered; modal with `useShortcutScope("modal", { exclusive: true })` under StrictMode blocks page shortcuts and
  restores them on close; `active` toggles push/pop; two providers keep separate registries; swapping the registry moves
  the entry; `renderToString` registers nothing and pushes no scope.
- Observed order: parent over child registering the same key, parent wins; siblings, the later one wins; a keys change
  gives a new higher order and flips the winner. This matches spec 4.11.
- React 18.2: only `useEffect`, `useRef`, `useContext` are used. No `use`, no ref-as-prop.
- Deps arrays: effect 1 `[registry, keys, scope, matchBy]` (the rest is read from refs), effect 2 lists every option;
  lint passes. Layout: one concept per file, logic files hold only functions, files are small (8 to 79 lines).
- Privacy: nothing from Lanzate, only generic names. Public API added: `useShortcut`, `useShortcutScope` from
  `lanzate-shortcuts/react` (no breaking change). `UseShortcutScopeOptions` appears in the `.d.ts` but is not exported by name.

## Findings
1. minor, `src/react/use-shortcut.ts:37-40`. The latest-handler and options refs are written in a passive effect, so a
   keydown that fires after commit but before passive effects (for example from a layout effect) sees the previous
   handler (reproduced: handler saw state 0 while state was 1). This is what spec 4.11 prescribes, and real key events
   rarely land in that window. Proposal: leave as is and mention it in the README, or write the refs in a layout effect
   (SSR warning risk in React 18, so not recommended).
2. minor, `src/react/index.ts` and `spec.md` 4.11. `ShortcutProviderProps` is exported by name but
   `UseShortcutScopeOptions` is not, and spec 4.11 still lists effect 1 deps without `matchBy` (the "What changed"
   line covers it). Proposal: export the type for consistency, or keep it internal on purpose; also edit the 4.11 deps
   line so it matches the code.

Notes (no action): two providers with different registries share one document listener, so for one key press the first
registry that consumes wins, as in the stage 5 spec. A throwing subscriber leaves a ghost entry (reproduced), documented in 4.11;
the claim there that the hint store behaves the same was not checked.

## Documentation updated
`tasks.md` stage 7: checkboxes verified, `Status: in tests`. `spec.md` already has the "What changed" line for stage 7.
