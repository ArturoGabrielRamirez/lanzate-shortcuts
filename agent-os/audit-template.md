# Feature Audit Template

Living document. Fill it in when closing a branch, before merging it into `dev`.
Save it as `agent-os/audits/<feature-slug>.md` with the result of each section.

---

## How to use this template

1. Copy it to `agent-os/audits/<feature-slug>.md`.
2. Fill in the header.
3. Read the spec in `agent-os/specs/<folder>/spec.md` if there is one.
4. Go through every section. Mark ✅ if covered, ⚠️ if partial, ❌ if missing, N/A if it does not apply.
5. For every ⚠️ or ❌, open an item in the backlog or in section 10.
6. Do not merge with a ❌ in Public API, Correctness or Privacy.

---

## Header

| Field | Value |
|-------|-------|
| Feature | |
| Branch | |
| Version | |
| Audit date | |
| Audited by | |
| Reviewer | |

### Public surface touched
> List the exports, hooks, components, CSS variables, `data-*` attributes and classes this feature adds or changes.

---

## 0. Executive summary

> 3-5 lines. What was built, whether it is complete, and any important risk. Write it for someone who has not read the code.

---

## 1. Spec vs implementation

> If `agent-os/specs/<folder>/spec.md` exists, check that what it specifies is implemented.

| Specified requirement | Status | Notes |
|-----------------------|--------|-------|
| | | |

**Gaps found:** (what the spec asked for and is missing, or what was built differently)

---

## 2. Public API and semver

**Central question:** can a user upgrade without their code breaking?

| Check | Status | Notes |
|-------|--------|-------|
| Every new export is intentional and documented | | |
| No internal module is reachable from the package `exports` by accident | | |
| Removed or renamed exports are listed as breaking changes | | |
| Types are exported and match the runtime behavior | | |
| Defaults are stable; new options are optional | | |
| The core subpath does not import React | | |
| The change is in `CHANGELOG.md` with the right version bump | | |

---

## 3. Correctness of the key engine and registry

**Central question:** does the right handler run, and only that one?

| Check | Status | Notes |
|-------|--------|-------|
| Key combinations match on non-QWERTY layouts (`event.key` vs `event.code`) | | |
| `Mod` is `⌘` on Mac and `Ctrl` elsewhere | | |
| Shortcuts do not fire while typing in inputs, textareas or contenteditable (unless opted in) | | |
| `ignoreWhenFocusWithin` and similar options behave as documented | | |
| IME composition does not trigger shortcuts | | |
| Conflicts between scopes are detected and resolved by priority | | |
| The scope stack works (the innermost scope, such as an open modal, wins) | | |
| Handlers are removed on unmount; no leaks or stale closures | | |
| `enabled: false` leaves no registration behind | | |

---

## 4. Edge cases

**Central question:** what happens when things are not as expected?

| Case | Status | Notes |
|------|--------|-------|
| Same shortcut registered twice in one scope | | |
| Shortcut registered while another is held down (key repeat) | | |
| Component unmounts during a key press | | |
| Empty registry → empty hint bar and no errors | | |
| Several providers or registries on one page | | |
| Rapid mode switching (`bar`, `inline`, `disabled`) | | |
| Very long labels or many shortcuts at once | | |

---

## 5. SSR and hydration

**Central question:** does the first render match on server and client?

| Check | Status | Notes |
|-------|--------|-------|
| No `window`, `document` or `navigator` access during render | | |
| The initial hint mode is stable; storage is read after mount | | |
| No hydration warnings with Next, Vite SSR or Remix | | |
| The persistence storage can be swapped and fails safely (private mode, quota) | | |
| The package works with the `"use client"` boundary where needed | | |

---

## 6. Accessibility

| Check | Status | Notes |
|-------|--------|-------|
| Hints use semantic `<kbd>` | | |
| `aria-keyshortcuts` is set on the target element when it applies | | |
| `disabled` mode leaves no trace in the DOM | | |
| Contrast and focus styles are usable in the default theme | | |
| Nothing relies on color alone | | |
| Components that can take focus are reachable and closable by keyboard | | |

---

## 7. Styling and theming

| Check | Status | Notes |
|-------|--------|-------|
| Components expose stable `data-slot`, `data-mode` and `ls-*` classes | | |
| Every visual value comes from a `--ls-*` variable | | |
| `theme.css` is generated from `tokens.json`, not edited by hand | | |
| Specificity is low, so users can override without `!important` | | |
| No Tailwind or framework is required to use the components | | |
| Hints can be hidden on small screens through configuration, not hard-coded | | |

---

## 8. Packaging and compatibility

| Check | Status | Notes |
|-------|--------|-------|
| ESM and CJS builds work and the type declarations resolve | | |
| `sideEffects` is correct for the CSS | | |
| `files` only includes what must be published | | |
| `peerDependencies` ranges cover the supported React versions | | |
| No dependency on Next or `next-intl` | | |
| Bundle size did not grow without a reason | | |

---

## 9. Tests and docs

| Check | Status | Notes |
|-------|--------|-------|
| New behavior has tests (`bun test`) | | |
| Tests cover the edge cases in sections 3 and 4 | | |
| `bunx tsc --noEmit` and lint pass | | |
| README and examples match the new API | | |
| `README.es.md` is updated too | | |

---

## 10. Privacy and brand

**Central question:** does this change publish anything internal?

| Check | Status | Notes |
|-------|--------|-------|
| No Lanzate source code copied as is | | |
| No internal routes, table or model names, prices, rates, customer or store data | | |
| No personal data, keys or internal URLs | | |
| Demo data is invented | | |
| A search of the diff for `lanzate` and internal terms was reviewed | | |
| No `Co-Authored-By` or "generated with" line in commits | | |

---

## 11. Technical debt created

> List everything left for later, with a suggested fix when it applies.

| Item | Priority | Suggested branch | Suggested fix |
|------|----------|------------------|---------------|
| | | | |

---

## Final result

| Section | Overall status | Open issues |
|---------|----------------|-------------|
| 0. Executive summary | | |
| 1. Spec vs implementation | | |
| 2. Public API and semver | | |
| 3. Engine and registry | | |
| 4. Edge cases | | |
| 5. SSR and hydration | | |
| 6. Accessibility | | |
| 7. Styling and theming | | |
| 8. Packaging | | |
| 9. Tests and docs | | |
| 10. Privacy and brand | | |
| 11. Technical debt | | |

**Merge decision:** ✅ Ready / ⚠️ Merge with documented debt / ❌ Blocks merge
