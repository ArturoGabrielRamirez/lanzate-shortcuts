# Stage 6 tests, round 1

Branch `feature/react-registry-context`. Result: all green. Stage status set to `ready for manual QA`. The tsup fallback was
not applied and is not needed (task left unticked on purpose).

## Tests written

- `tests/react/registry-context.test.tsx` (DOM, Testing Library, `cleanup` after each test, listener state reset): provider
  gives the `registry` prop; no provider gives the default registry; nested providers (innermost wins, outer back beside it);
  sibling providers stay apart; value stable across re-renders (state-driven re-renders of a consumer); changed `registry`
  prop switches consumers; no leak outside the provider; no extra DOM element (exact `innerHTML`); empty children; hook alone
  registers nothing.
- `tests/react/registry-context-ssr.test.tsx` (no DOM): no `document`/`window`; a subprocess whose `document` and `window`
  getters throw imports and renders both with and without a provider with no error; provider prop on the server; default on
  the server; same HTML with and without the provider; text children.
- `tests/dist/shared-core.test.ts` (reads `dist/`, `describe.skipIf` plus a visible `console.warn` when `dist/` is missing):
  four entries load (core ESM, core CJS via `createRequire`, react ESM, react CJS); default registry identical across the
  four; provider per react bundle; registries from core ESM, core CJS and both react bundles attach exactly one `document`
  keydown listener and all four handlers fire from real `KeyboardEvent`s; unregistering all but the last removes nothing, the
  last removes exactly once; core lists a shortcut registered through the react bundle; every `.js`/`.cjs` in `dist/react`
  starts with `"use client"` and none in `dist/core` does.

## Runs

- `bun test tests/react`: 16 pass. `bun test tests/dist` (dist present): 7 pass. With `dist/` moved away: 0 pass, 9 skipped, 0 fail,
  with the warning shown (dist restored afterwards).
- `bun test` x2: 620 pass, 0 fail (26 files). `bun test --randomize` seeds 1, 42, 12345: 620 pass each.
- `bun run typecheck`, `bun run lint`, `bun run format:check`: clean. `bun run build`: ok. `bun run check:package`: publint
  "All good", attw green (node10 ignored by profile). `bun run test:dist`: builds, 7 pass.
- Two first-draft test errors were test bugs and were fixed in the tests (an update outside `act`; a re-render that React
  bailed out of because the children element was the same).

## Findings

1. important (repo config), `.gitignore:2`: the pattern `dist/` also ignores `tests/dist/`, so `tests/dist/shared-core.test.ts`
   would never be committed (`git check-ignore -v` confirms; it does not show in `git status`). Proposal: change it to `/dist/`
   (and re-check nothing else relied on it), or force-add the file. Not changed here; the coordinator or owner decides.
2. minor: with a stale `dist/` from an older build, plain `bun test` runs the dist test against it. `bun run test:dist` always
   rebuilds first, which is the supported way.
3. minor: `ShortcutProvider` takes `children` as a required prop, so tests pass children as JSX children (the dist test passes
   `children` in the props object). No code issue.

No bug in library code was found.

## Manual check (owner)

1. In the repo root run `bun run test:dist`. It builds, then 7 tests pass.
2. Run `bun run clean`, then `bun test`: the whole suite passes and prints
   `[dist test] dist/ is missing: skipping tests/dist`. Then `bun run build` again.
3. Open `dist/react/index.js` and `dist/react/index.cjs`: line 1 is `"use client";`. Open `dist/core/index.js` and `index.cjs`: no
   such line.
4. Run `bun run check:package`: publint "All good", attw green on node16 and bundler.
5. Optional, in a scratch Next.js or Vite app (not in this repo) with the packed tarball (`bun pm pack`): wrap a client
   component in `<ShortcutProvider registry={createShortcutRegistry()}>` imported from `lanzate-shortcuts/react`, call
   `useShortcutRegistry()` inside, and check the page has no extra wrapper element and the server render has no warning.
   Render the same hook outside the provider and confirm it returns the default registry (same object as
   `getDefaultShortcutRegistry()` from `lanzate-shortcuts`).
6. Not covered by tests and not applicable yet: hints, the three modes, Mac keyboard, non-US layouts, screen readers and
   mobile (no UI or key handling in this stage; they come from stage 7 on).
