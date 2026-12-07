# Plan review 2: visual components and theme

Reviewed: `spec.md` and `tasks.md` (round 1, seven stages) against `planning/requirements.md` and the code on `feature/visual-components`. First step: check each of the 13 findings of review 1 in the spec and the tasks themselves, not in the "Changes from review 1" section.

## Result: WITH REMARKS

There are no blocking or important findings. There are 9 minor ones.

## Review 1 findings, verified

| # | Finding | Status | Where it holds |
|---|---|---|---|
| 1 | Wrapper contradicts "no trace" (blocking) | Resolved | `spec.md` 4.4 is a fragment `<>{child}{showHint && <Hint/>}</>`. The child is first, so its position is fixed and it does not remount. In `bar`, `disabled` and `visible={false}` the output is exactly the child. Section 6 and the 9 table agree. Stage 4 tests assert that innerHTML equals the bare child and that the DOM node, value and focus survive a mode change. Q3 is reframed with (A) as the default. |
| 2 | Standalone hint and badge in `disabled`; `ignoreMode` | Resolved, with a wording problem (see R2-3) | `ignoreMode` is gone (3.1, 11). Q7 is added. |
| 3 | eslint and prettier for `design/` | Resolved | Spec 2 and 5, and tasks stage 1, add `design/**` to eslint `ignores` and `design` to `.prettierignore`. Checked: `eslint.config.js` only ignores `dist` and `node_modules`, and `.prettierignore` only `dist` and `agent-os`. `scripts/*.ts` do not need browser globals, because the typescript-eslint preset turns off `no-undef` for `.ts`. |
| 4 | (a) hook called conditionally, (b) `aria-hidden` on the hint | Resolved | 4.1 calls `usePlatform()` unconditionally, and the `platform` prop is cut. 4.4 never sets `aria-hidden` on the hint and tests a non-forwarding child. |
| 5 | Contrast test too late | Resolved | The test and `tests/helpers/oklch.ts` are in stage 2. Stage 1 shows the ratios. A palette change is possible in stage 2, before any component exists. |
| 6 | Packaging proof | Resolved | The attw `--exclude-entrypoints ./theme.css ./styles.css` fallback is planned in stage 2 (`--exclude-entrypoints` is a real attw CLI flag). A `npm pack` presence check is planned. The CSS `exports` values are plain strings. `sideEffects` is kept. |
| 7 | Style Dictionary 5 details | Resolved | Explicit `--ls-${path.join("-")}`, quoted separator with a test, no references, SD5 under Bun checked first with a node fallback, string-exact `oklch` test. See R2-6 for what is still open. |
| 8 | `hideBelow` has two hooks | Resolved | Only `data-hide-below` remains (3.4, 4.8). |
| 9 | Surface cut | Resolved | `platform`, `max`, `filter`, `includeUnlabeled`, `top` and `placement` are removed and listed as deferred. `modes` stays, and the spec says so. |
| 10 | `data-mode` meant three things | Resolved | `data-active-mode` and `data-option` are used. `data-mode` is gone. |
| 11 | Estimate and stage 5 parallel | Resolved | The estimate is 6 to 7 days, there are seven stages and all are sequential. |
| 12 | `color-scheme` and duplicated dark block | Resolved | Spec 3.3 and 4.9, and tasks stage 2. One source prints the dark declarations twice. |
| 13 | Key gap from CSS | Resolved | 4.1 says the gap comes from `gap` on `.ls-keys`, not from whitespace. |

Code citations re-checked and still true: `usePlatform` has `"other"` on the server and in the hydration render. `useHintMode` hydrates in an effect, and `hydrate()` is idempotent (`hint-mode-store.ts:25-27`), so many `WithShortcut` components calling it is safe. `useShortcuts` is active-only by default with an empty server snapshot. `getKeyParts` takes `string | ParsedShortcut` and shows only `steps[0]`; the parser produces one step today (`parse-keys.ts:99`), so there is no sequence case to cover. `ShortcutEntry` has `keys`, `parsed` and `label`. `package.json` has the `sideEffects`, `files` and `check:package` the spec describes.

## Coverage table

| Requirement | Spec section | Stage |
|---|---|---|
| ShortcutHint, `kbd`, platform format, usable alone | 3.1, 4.1, 4.2 | 3 |
| WithShortcut, conditional, controlled by props | 3.1, 4.4 | 4 |
| Keys-only or label+keys by prop | 3.1 (`content`), 4.2 | 3 |
| Position prop with default (💡) | Q2: only `end` exists, no prop | 4 (see R2-8) |
| Small screens configurable | 3.1, 4.8, Q1 | 3, 4, 5 |
| ShortcutBadge | 3.1, 4.3, Q5 | 4 |
| Contextual bar reads the registry | 4.5 | 5 |
| Mode toggle bar/inline/disabled | 4.6 | 6 |
| `disabled` leaves no trace | 4.4, 4.5, 6, 11 | 4, 5 (toggle and standalone hint: R2-3) |
| a11y: `kbd`, `aria-keyshortcuts` | 4.4, 7 | 3, 4, 7 |
| Hydration safe | 4.1, 8 | 3 to 6 (SSR tests per stage) |
| data-*, ls-*, low specificity, no Tailwind | 3.4, 4.8 | 3 to 6 |
| tokens.json DTCG, Style Dictionary as devDep, theme.css only | 4.9 | 2 |
| Industrial default, rounded, overridable | 3.3, 6 | 2 |
| Stage 1 comparison page, 3 or 4 variants, owner picks | 11, tasks stage 1 | 1 |
| No Lanzate code copied | 12 | all |
| No runtime dependency, React 18 and 19, no UI SDK | 11, 12 | all |
| Core does not grow | 1, 12 | 7 (size record) |
| Exported from `lanzate-shortcuts/react`, CSS separate | 3.1, 3.2 | 2, 3 |

Every ✅ is covered by a spec section and by a stage.

## Findings (all minor)

R2-1. **minor**, `spec.md:500-501`, `tasks.md:90, 129`. The new tests are not told to survive a plain `bun test`. CI runs `bun test` before `bun run build` (`ci.yml:30-32`). The existing `tests/dist/shared-core.test.ts` skips itself with a message when `dist/` is missing. Two new tests are ambiguous. `tests/styles/styles-css.test.ts` says every `var(--ls-*)` exists "in `theme.css`". `tests/dist/theme-css.test.ts` and the pack check must follow the same skip pattern. Proposal: say that `styles-css.test.ts` calls `buildTheme()` and `buildStyles()` in process (not `dist/`), and that every new `tests/dist/*` file uses the `existsSync` skip. The `npm pack --dry-run` check also needs `npm` in the test environment. A skip when `npm` is missing, or `bun pm pack --dry-run`, avoids a surprise.

R2-2. **minor**, `spec.md:207-212` against `spec.md:70-71, 297`. `useKeyParts` accepts `string | ParsedShortcut`, and 4.5 says the bar builds each hint "from `entry.parsed`". But `ShortcutHintProps.keys` is `string` only, so the bar cannot pass `entry.parsed` without widening the public prop. Proposal: the bar passes `entry.keys` (a string, memoized parse), and `useKeyParts` takes only a string. That keeps `keys: string` as the public contract.

R2-3. **minor**, `spec.md:236, 249, 13, 320-322`. Q7 is open (❓), but 4.2, 4.3 and the "Changes after review 1" box say "owner decision Q7" as if it were taken. Reword to "default until the owner answers Q7". The toggle also stays in `disabled` mode, and the requirement says `disabled` leaves no trace. The spec says "by design" but does not ask. Fold the toggle into Q7 ("the standalone hint, the badge and the toggle are placed by the app, so they render in `disabled`").

R2-4. **minor**, `spec.md:332-334`, `tasks.md:121-123, 159`. `buildStyles()` "concatenates them in that order" (base, hint, badge, with-shortcut, bar, toggle). In stage 3 only `base.css` and `hint.css` exist. State that the function takes an explicit ordered list and skips nothing, with the list extended in each stage, or that it skips missing files. Do not read the directory alphabetically: `badge` would come before `hint`.

R2-5. **minor**, `spec.md:439-443`, `tasks.md:78, 84`. The contrast test needs a defined list of pairs, otherwise "text 4.5 / non-text 3" passes with gaps. At least: key-fg on key-bg, key-fg on surface for the outline variant (transparent), bar-fg on bar-bg, muted text on the bar, `toggle-active-fg` on `toggle-active-bg`, and focus on surface. The last pair is the risky one. White text on the coral accent (about `oklch(0.68 0.18 35)`) is near 3:1, so the active fg must be dark or the accent darker. The bar is "translucent with blur": the helper has to composite alpha over the surface, or the test must use the opaque fallback colour. Say which.

R2-6. **minor**, `spec.md:351-365`. The spec does not say which DTCG `$type` the CSS-string tokens use (`--ls-bar-shadow`, `--ls-bar-blur`, `--ls-bar-separator`, `--ls-font-mono`). A `shadow` type in DTCG is an object, not a CSS string. Style Dictionary 5 may warn or throw on a value that does not match its type. Proposal: use the closest valid type (`dimension`, `fontFamily`) or no `$type` for pure CSS strings, and have the stage 2 check confirm that SD5 builds with no warnings.

R2-7. **minor**, `spec.md:435`. The text says `aria-keyshortcuts` uses "`Meta+K` on any platform for `mod`, resolved per platform". That is self-contradictory. `getAriaKeyShortcuts` resolves `mod` to `Control+K` on non-Mac and `Meta+K` on Mac. Fix the sentence. It also means the server and hydration render have `Control+K`, then `Meta+K` after mount, the same as the visible hint. Say so in 8.

R2-8. **minor**, `requirements.md:20`, `spec.md:547-550`. The 💡 "position is a prop with a sensible default" is now covered only by Q2 (recommendation: no prop, `end` only). That is acceptable because it is a proposal and the owner is asked, but the stage 1 gate should say plainly that accepting Q2(a) means there is no position prop in 0.1. If it is not accepted, the estimate note already says about +0.5 day.

R2-9. **minor**, `spec.md:278-279`, `8`. With a stored `inline` mode the hint appears after hydration, so the element's neighbours shift (layout shift). It is inherent to the hydration-safe design. Document it in the README stage (stage 7) with the option of an app-level default mode. It does not change the plan.

## Checked and fine

- New contradictions from the revision: none found between the fragment, the `ls-with-shortcut__hint` class, the data attribute table, the tests and the stages. `data-mode` and `ls-*--hide-below-*` do not appear anywhere in the tasks.
- Hooks order is fixed in `WithShortcut` (`useHintMode`, `useKeyParts`, both unconditional). `ShortcutBar` has no hook after its early `return null`, because the content is a separate component.
- Packaging: `exports`, `files`, `sideEffects` and peers are consistent with the code. The core entry is untouched, the CSS is opt-in, and there is no new runtime dependency, no `next` and no `next-intl`. The `"use client"` banner already covers the react entry.
- Stages: each leaves the library building. Stage 2 adds `build:css` with tokens only, and stage 3 extends it with styles. The sequential order is right.
- Privacy: only brand and design values appear ("like Lanzate today", the look reference). No internal routes, models, prices, customers or URLs. Demo text is invented. Nothing is copied.
- Conventions: functions only (scripts too), types and constants in their own files, English, Conventional Commit messages, branch names with the right prefixes.

## Questions for the user

None new. Q1 to Q7 stay as written. Suggested wording changes: R2-3 (Q7 includes the toggle) and R2-8 (Q2 states there is no position prop).

## Files touched

- `C:/Users/user/code/NextJS/lanzate-shortcuts/agent-os/specs/2026-12-06-visual-components/reviews/plan-review-2.md` (created). No other file changed.
