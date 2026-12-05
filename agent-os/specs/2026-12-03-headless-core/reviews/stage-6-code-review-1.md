# Stage 6 code review, round 1

Branch `feature/react-registry-context`. Files: `src/react/registry-context.tsx`, `src/react/types/shortcut-provider-props.ts`,
`src/react/constants/shortcut-registry-context.ts`, `src/react/index.ts`, `package.json` (`test:dist`), `tasks.md`.
Result: DONE (no blocking or important findings). Stage status set to `in tests`.

## Verification run

- `bun run typecheck`, `bun run lint`: clean. `bun test`: 597 pass, 0 fail.
- `bun run build`: ok. `bun run check:package`: publint "All good", attw green for node16 (CJS and ESM) and bundler on both
  entries (node10 ignored by profile).
- Scratch scripts outside the repo (scratchpad), run with bun and happy-dom + Testing Library:
  - SSR (`renderToString`): no window/document before or after import and after render. Provider with `registry` prop returns
    that registry; nested providers, innermost wins; no provider returns `getDefaultShortcutRegistry()`; output has no extra
    element (`<span>x</span>`, and text children render as plain `txt`).
  - Client: context value is the same registry across re-renders (3 renders checked); changing the `registry` prop switches to
    the new one; no provider falls back to the default.
  - React 18.2 (bundle copied next to a react@18.2.0 install): SSR works, same results. Source uses only `createContext`,
    `useContext`, JSX: no `use`, no ref-as-prop, no other 19-only API. `peerDependencies` `^18.2.0 || ^19.0.0` is right.
  - `"use client"`: first line of `dist/react/index.js` and `index.cjs`; absent from `dist/core/index.js` and `index.cjs`.
    Only at the top of the file (1 occurrence).

## Shared-core observations (input for the dist test)

The react bundle inlines the core modules it needs (registry, dispatch, listener, default registry; tree-shaken). Both
`Symbol.for("lanzate-shortcuts/default-registry/v1")` and `Symbol.for("lanzate-shortcuts/listener/v1")` appear once in
`dist/react/index.js` and once each in `dist/core/index.js`. Observed in one process (bun, happy-dom):

- `getDefaultShortcutRegistry()` from core ESM === from core CJS === `useShortcutRegistry()` result (no provider) from react ESM
  === from react CJS. All four are the same object.
- Counting `document.addEventListener("keydown")`: registering one shortcut each through core ESM `createShortcutRegistry`, core CJS
  `createShortcutRegistry`, the core default registry, the react-ESM-bundled default registry and the react-CJS-bundled default
  registry gives exactly **1** add. All handlers fire from a dispatched `KeyboardEvent`. Unregistering all but the last gives 0
  removes; the last unregister gives exactly 1 remove.
- Known limit: the react `.d.ts` and the react JS carry their own copy of the code, so a future version bump of the state shape
  (v1 keys) would be needed to keep copies from different package versions apart. This is by design (spec 8). Nothing to fix.
- The core `getActiveShortcuts()` on the default registry lists entries registered through the react-bundled copy (3 of 3).
- Node (not bun) could not load the scratch script because of Windows absolute-path ESM URLs; this is a scratch-script issue,
  not a library issue. The tester should use bun (the repo test runner) and `createRequire` for the CJS files.

Conclusion for the tester: write `tests/dist/shared-core.test.ts` asserting exactly these (identity of the default registry
across the four bundles, one keydown listener add, one remove at the end, `"use client"` only on react). The tsup fallback is
not needed; leave task 5 unticked until the test confirms it.

## d.ts

`dist/react/index.d.ts` inlines a structural `ShortcutRegistry` interface (and handle, options, etc.), but does not export it.
A scratch `tsc` (strict, `exactOptionalPropertyTypes`, `skipLibCheck: false`) confirmed `ShortcutRegistry` from `dist/core` is
assignable both ways to `ReturnType<typeof useShortcutRegistry>` from `dist/react`, and that a core registry satisfies
`ShortcutProviderProps`. Nominal-type risk is nil because everything is plain interfaces.

## Findings

1. minor, `src/react/registry-context.tsx:10`: the doc comment says the value only changes when the caller passes a different
   registry. Correct. Nothing to change; noted because `ShortcutProvider` returns a fresh element each render (normal).
2. minor, `src/react/types/shortcut-provider-props.ts`: `children: ReactNode` is required, so `<ShortcutProvider registry={r} />`
   is a type error; matches spec 3.2. No change.
3. minor (process), `tasks.md` stage 6: the dist test task and the optional fallback are still unticked, which is correct until
   the tester writes the test. The size note ("about 8.1 KB gzip") matches: `dist/core/index.js` is 8097 bytes gzip,
   `dist/react/index.js` 7895 bytes gzip (it contains the inlined registry, so react entry weight is not additive for apps that
   import both).

## Checklist

- Public API additions (all 0.x, flagged): `ShortcutProvider`, `useShortcutRegistry`, type `ShortcutProviderProps` from
  `lanzate-shortcuts/react`. No other export, CSS variable, `data-*` or `ls-*` change. `package.json` adds only the `test:dist`
  script. No breaking change.
- SSR: nothing touches window/document/storage at import or render. Default registry is only created on call (render without
  provider); it touches no DOM until a shortcut is registered.
- Cleanup: nothing to clean up (no effects). a11y: no DOM output.
- Layout convention: constant in `constants/`, props in `types/`, logic file has only functions. File names kebab-case.
  Sizes: 21, 5, 8 lines. Core untouched, no React import in `src/core`, no Next or `next-intl`, no classes.
- Fidelity to plan: matches spec 3.2 and 4.13 exactly; nothing missing and nothing extra. Spec "What changed during
  implementation" got a stage 6 line.
- Privacy check: no Lanzate code, routes, names, prices, customers, personal data or keys in the diff; no demo data.

## Questions for the user

None.
