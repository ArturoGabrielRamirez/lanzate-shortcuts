# Plan review 1: visual components and theme

Reviewed: `spec.md`, `tasks.md` (round 0) against `planning/requirements.md` and the code on `feature/visual-components`.

## Result: BLOCKED

One blocking finding (the `WithShortcut` wrapper contradicts a user decision) and four important ones.

## Coverage table

| Requirement (requirements.md) | Spec section | Stage |
|---|---|---|
| ShortcutHint, semantic kbd, platform format via usePlatform, usable alone | 3.1, 4.1, 4.2 | 3 |
| WithShortcut, conditional, controlled by props | 3.1, 4.4 | 4 |
| Hints choose keys-only or label+keys | 3.1 (`content`), 4.2 | 3 |
| Position prop with default (proposal) | 3.1 (`placement`), Q2 | 4 |
| Small screens configurable | 3.1 (`hideBelow`), 4.8, Q1 | 3, 4, 5 |
| ShortcutBadge | 3.1, 4.3, Q5 | 3 |
| Contextual bar reading the registry | 3.1, 4.5 | 5 |
| Mode toggle bar/inline/disabled | 3.1, 4.6 | 5 |
| **disabled leaves no trace in the DOM** | 4.4, 6, Q3 | 4 (**contradicted**, finding 1) |
| a11y: kbd, aria-keyshortcuts | 4.4, 7 | 3, 4, 6 |
| Hydration safe | 4.1, 8 | 3, 4, 5 |
| Layers, data-*, ls-*, low specificity, no Tailwind | 3.4, 4.8 | 3 to 5 |
| tokens.json DTCG -> Style Dictionary (devDep) -> theme.css only | 4.9 | 2 |
| Default theme industrial, rounded, overridable | 3.3, 6 | 2 |
| Stage 1: comparison page, 3 or 4 variants, owner picks | 11, tasks stage 1 | 1 |
| No Lanzate code copied | 12 | 1 to 6 |
| No runtime dependency, React 18 and 19, no UI SDK | 11, 12 | all |
| Core does not grow | 1, 12 | 6 (size record) |
| Components exported from `lanzate-shortcuts/react`, CSS separate | 3.1, 3.2 | 2, 3 |

Every checked item has a spec section and a stage. The only coverage failure is the contradiction in row "disabled".

## Findings

1. **blocking**, `spec.md:231-248, 382-383, 493-498` (Q3), `requirements.md:24`. The wrapper `<span class="ls-with-shortcut">` is always rendered, including in `disabled` and `bar` mode, and the spec itself says it is "a trace". Requirements say (decided, not a proposal) "`disabled` mode leaves no trace in the DOM", and `accessibility.md:8` / `components.md` pattern 4 say no attributes and no empty wrappers. The spec reinterprets a user decision and then asks the owner to waive it in Q3. The wrapper is also visible in layout: `display: inline-block; position: relative` (4.4) changes the layout of every wrapped element (a full-width block button shrinks) even when no hint shows. The stated reason against option B is wrong: the tree-shape argument does not hold. `<>{cloneElement(child)}{showHint && <Hint/>}</>` keeps the child at a fixed position, so it does not remount when the hint is added or removed. Propose: default to a fragment, child first, hint as a conditional following sibling. Disabled and bar leave exactly the user's element. Placement is then limited to in-flow after the element (`end`), with corner placements as an opt-in `container` mode or deferred (CSS anchor positioning or a wrapper only when the app asks for corners). Q3 must be asked with this corrected framing, and the default must be the literal "no trace" until the owner says otherwise.

2. **important**, `spec.md:215, 382` plus `requirements.md:24`. Standalone `ShortcutHint` and `ShortcutBadge` "always render", including in `disabled` mode. Requirement says disabled leaves no trace. Ambiguous: a hand-placed hint arguably should ignore the mode, but the spec does not ask. Add a question for the owner: do standalone hint and badge honor `disabled` (render nothing)? Recommendation: they ignore the mode by default (documented), but `WithShortcut`, the bar and anything the library places obey it. Also `ignoreMode` (`spec.md:94`) renders hints and injects `aria-keyshortcuts` in disabled mode, which contradicts the same rule. Drop `ignoreMode`, or state it is an explicit opt-out.

3. **important**, `tasks.md:38-40` (stage 1), `eslint.config.js:5-20`. Stage 1 says "the folder holds no TS" so lint stays green, but `compare.js` is a `.js` file and `eslint .` lints it. The flat config sets no browser globals, so `document`/`window` raise `no-undef`. `format:check` (CI, `ci.yml:32`) also checks `design/**/*.html|css|js`, `tokens/tokens.json` and `scripts/`: only `dist` and `agent-os` are in `.prettierignore`. Propose: add `design` to the eslint `ignores` (or add `globals.browser` for that folder) and decide whether `design` goes in `.prettierignore`; list this in stage 1 tasks and in spec section 5 (which says `.prettierignore` needs no change).

4. **important**, `spec.md:240-247`, `use-key-parts` at `spec.md:193`. Two a11y/hook issues.
   (a) `platformOverride ?? usePlatform()` calls a hook conditionally. If the prop flips between renders the hook order changes. Call `usePlatform()` unconditionally and pick afterwards.
   (b) The floating hint gets `aria-hidden="true"` whenever `aria-keyshortcuts` is injected via `cloneElement`, but injection silently fails when the child is a custom component that does not forward unknown props. Result: no attribute and a hidden hint, so assistive tech gets nothing. Propose: do not set `aria-hidden` on the hint (the kbd text is a sibling, a mild duplicate at worst), or document that the child must forward props and test it with a non-forwarding child.

5. **important**, `tasks.md:211` (stage 6), `spec.md:399-401`. The contrast test needs only `tokens.json`, but it runs last, after the owner approved a look and after stages 3 to 5 built on it. The spec already notes the coral on cream is about 2.9:1. A failure in stage 6 forces a change to the approved palette late. Move the contrast test (and the oklch-to-sRGB helper) to stage 2, and show the ratios on the stage 1 page or in its README.

6. **important**, `spec.md:343-345`, `tasks.md:69`. Packaging proof is thin. `attw --pack . --profile node16` may flag the two `.css` subpaths (it resolves entrypoints expecting JS or types); publint is usually fine. The plan only says "verify". Add the fallback up front: `attw ... --exclude-entrypoints ./theme.css ./styles.css` in `check:package` if needed, and a `tests/dist` check that both files exist in `npm pack` output. Also add: the `exports` values for CSS are plain strings (no `types` condition), which is correct for side-effect imports; say so. `sideEffects: ["**/*.css"]` is fine as is.

7. **important**, `spec.md:326-336`, `tasks.md:62-66`. Style Dictionary 5 assumptions are untested and a few details are wrong or missing:
   - `name/kebab` plus `prefix: "ls"` yields `ls-key-bg`, not `--ls-key-bg`; the custom format must add `--` (write it explicitly).
   - `--ls-bar-separator` needs the CSS string quotes inside the token value (`"\"·\""`); with no transforms a bare `·` is invalid CSS in `content: var(...)`. Add a test.
   - Dark values in `$extensions` with no references/transforms are fine, but state that token references (`{color.accent}`) are not used, or they will not resolve.
   - Confirm SD 5 runs under Bun (`bun scripts/build-tokens.ts`) in stage 2 before building on it; it uses ESM and node APIs. The CI `node` job only runs `bun run build` then loads the JS, so it does exercise this: good.
   - `import.meta.main` is Bun-only; fine for scripts, but `tsconfig.test.json` has `types: ["bun"]` so typecheck is OK.
   The oklch concern is correctly handled by "no value transforms" plus a test; keep that test string-exact (`95%` form).

8. **minor**, `spec.md:312-314`. `hideBelow="touch"` is not a "below" breakpoint, and the option is expressed as class plus `data-hide-below` (two hooks for one fact). Keep the data attribute, drop the `ls-*--hide-below-*` class variants, or rename to `hide`. Choose one.

9. **minor**, simplicity (nothing in requirements asks for these): `platform` prop on all four components (the registry already takes a `platform` option, `registry.ts:51`), bar `max`, `filter`, `includeUnlabeled`, `position="top"`, six placements, `ShortcutModeToggle.modes`. Propose cutting `platform` (use the registry option in tests), `max`, `filter` and `top` for 0.1; every one is public API from 0.1.0.

10. **minor**, `spec.md:176, 174`. `data-mode` means three different things (current mode on WithShortcut and toggle root, fixed `"bar"` on the bar, option mode on toggle options). Since `data-*` is public API, use `data-active-mode`/`data-option` or document the meaning per slot.

11. **minor**, `tasks.md:237-251`. Estimate 4.5 to 5 days is optimistic: it assumes one review round per stage, no owner latency, and stage 3 contains two components, six files of types, SSR tests and the `build-styles` script. Stage 6 includes two READMEs, an oklch helper, an e2e test and bundle recording in 0.75 day. Realistic: 6 to 7 working days, plus owner turnaround at the stage 1 gate. Stage 5 "parallel with 4" conflicts on `src/react/index.ts` and `build-styles.ts`; keep them sequential.

12. **minor**, `spec.md:165-166`. Add `color-scheme: light dark` (or per scheme) to the generated blocks so native form controls and scrollbars match; and note the `@media` dark block duplicates the `[data-ls-color-scheme="dark"]` declarations, so the generator should emit them from one source.

13. **minor**, `spec.md:196`. `separator === null` on mac makes caps adjacent; screen readers read "command K". Fine, but also state the gap comes from CSS (`gap` on `.ls-keys`), not whitespace, so SSR and client text stay identical.

Checked and fine: all cited code lines exist and match (`format-keys.ts:13,32,38`, `use-hint-mode.ts:10-19`, `use-platform.ts:20-23`, `use-shortcuts.ts:12-24`, `registry.getLabel`, `entry.parsed`); core is not touched and the lint rule blocks React there; hooks match the SSR claims (server snapshots return the default mode, `"other"` and an empty array); `forwardRef` and `cloneElement` keep `ref` on React 18 and 19; `useId` exists in 18; no 19-only API; `"use client"` banner already on the react entry; no Next dependency; no Lanzate code or internal names found in spec, tasks or requirements (brand and design values only, which the owner approved). Types match `exactOptionalPropertyTypes` (all optionals typed `| undefined`).

## Questions for the user

1. Q3 reframed: should `WithShortcut` leave literally nothing in `disabled`/`bar` mode (fragment, hint as following sibling, only the `end` placement in 0.1)? Options: (A) fragment, in-flow only; (B) wrapper kept as in the spec, accepting a trace and a layout change. Recommendation: (A).
2. Should the standalone `ShortcutHint` and `ShortcutBadge` render in `disabled` mode? Options: always render (placed by hand); render nothing when disabled. Recommendation: always render, and drop `ignoreMode`.
3. Keep the extra props (`platform`, `max`, `filter`, `position="top"`) in 0.1? Recommendation: drop them.

## Files touched

- `C:/Users/user/code/NextJS/lanzate-shortcuts/agent-os/specs/2026-12-06-visual-components/reviews/plan-review-1.md` (created). No other file changed.
