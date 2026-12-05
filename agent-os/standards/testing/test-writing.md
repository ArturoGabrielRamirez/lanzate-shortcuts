## Test writing standards

Tests run with `bun test` (`bun:test`) and live in `tests/`. For this library the tests are the main protection of the public API, so they are not optional or deferred.

- **Test behavior, not implementation**: assert what a user of the API observes, not how it is built. This keeps tests stable across refactors.
- **Cover the edge cases that define the library**: repeated registration, key repeat, unmount during a key press, several scopes and conflicts, non-QWERTY layouts (`event.key` vs `event.code`), IME composition, typing in inputs, cleanup of listeners, and SSR-safe behavior.
- **Core tests need no DOM**: do not import `tests/dom.ts`. They should run the way they would in plain Node or on a server. `tests/core-env.test.ts` guards this.
- **DOM and React tests opt in**: import `{ setupDom, cleanupDom }` from `tests/dom.ts` and call `beforeAll(setupDom)` and `afterAll(cleanupDom)`. Bun runs all files in one process and caches modules, so every DOM file registers the DOM itself and removes it when it finishes. Use `@testing-library/react` for hooks and components.
- **Test helpers follow the layout rule**: interfaces and types used by a helper live in `tests/helpers/types/`, one file per concept, never inside the helper. Import library types instead of redefining them in tests; one-line local aliases of a test file may stay in it.
- **No classes, tests included**: the "functions, never classes" rule and the `no-restricted-syntax` lint rule apply to `tests/` too. The single exception is a React error boundary in `tests/helpers/`, because React has no function equivalent. It must carry `// eslint-disable-next-line no-restricted-syntax` with a comment explaining why. Any other class is not allowed.
- **Constants and small helpers used by a single test file stay in that file**, and move to `tests/helpers/` once two files need them.
- **Test public API, not internals**: import from the entry points a user would import from, and assert the `data-*` and `aria-*` attributes that are part of the contract.
- **Clear test names**: describe the situation and the expected result.
- **Isolated and fast**: no network, no real timers where fake ones work, no shared state between tests. Unit tests run in milliseconds.
- **Do not bend a test to make it pass**: if a test shows a bug, report the bug.
- **Fixtures are invented and generic**: never use Lanzate data.
- **Before opening a pull request**: `bun run typecheck`, `bun run lint` and `bun test` pass.
