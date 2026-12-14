# Stage 7 implementation notes (code part)

## Changes

- `src/styles/toggle.css`: the toggle option hover rule `:where(.ls-toggle__option:hover:not([data-active]))` is now
  wrapped in `@media (hover: hover)`, like the cycle and select hover rules. `:where` kept, no `!important`.
  Specificity unchanged (zero). No public API change (the `ls-*` class and selector are the same; touch devices
  no longer get a sticky hover).

## Packaging check (no library change needed)

- `package.json` `exports` already has `./theme.css` -> `./dist/theme.css` and `./styles.css` -> `./dist/styles.css`
  as plain strings.
- `src/react/index.ts` exports the eight components and none of `useModeControl` or `useTooltipState`.
- `check:package` (publint + attw) passes.
- `test:dist` = `bun run build && bun test tests/dist`. Current coverage: `shared-core.test.ts` (four entries load,
  only `ShortcutProvider` and `useShortcutRegistry` are asserted as react exports, shared default registry, one keydown
  listener, `"use client"` only in react bundles), `theme-css.test.ts` and `styles-css.test.ts` (dist file equals
  the builder output, `exports` entry is a plain string, file is in the `npm pack` tarball). Not covered yet: that the
  react bundles (ESM and CJS) export the eight components, and that they do not export `useModeControl` or
  `useTooltipState`.

## Bundle sizes (bytes, gzip -9)

| File | Raw | Gzip |
| --- | --- | --- |
| `dist/core/index.js` | 30169 | 8100 |
| `dist/react/index.js` | 54532 | 13591 |
| `dist/theme.css` | 9839 | 1565 |
| `dist/styles.css` | 25196 | 5248 |

Baseline: `origin/main` has no `src/` (docs only), so there is no earlier build to compare from there. A baseline
from the start of phase 3 was not measured (it would need a build of that old commit); the numbers above are the
"after" values. `dist/core/index.js` has not been touched by phase 3 code (only `src/react` and `src/styles`).

## Tests failing because of this change

- `tests/styles/toggle-css.test.ts`: "tray, option and mark declarations > hover only touches the inactive options,
  and the focus ring uses the focus color" (line 134) looks the rule up at top level; it now sits inside
  `@media (hover: hover)`. The tester must update it.

## Baseline sizes (start of phase 3) and growth

Baseline: the build of merge `bc36a85` (PR #16, the last state before any phase 3 library code), measured in a temporary worktree that was removed afterwards. Bytes, gzip -9.

| File | Before raw | Before gzip | After raw | After gzip | Growth raw | Growth gzip |
| --- | --- | --- | --- | --- | --- | --- |
| `dist/core/index.js` | 30169 | 8100 | 30169 | 8100 | 0 | 0 |
| `dist/react/index.js` | 32160 | 8624 | 54532 | 13591 | +22372 | +4967 |
| `dist/theme.css` | none | none | 9839 | 1565 | new | new |
| `dist/styles.css` | none | none | 25196 | 5248 | new | new |

`dist/core/index.js` is byte for byte the same size as before phase 3, as planned. The react entry grew by the eight components, and the two stylesheets are new files that apps import only if they want the default look.
