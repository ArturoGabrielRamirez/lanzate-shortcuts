# Agent workflow (shared rules)

Every `feature-*` agent reads this file before doing anything. It is coordinated by the `feature-pipeline` skill
(`.claude/skills/feature-pipeline/SKILL.md`), which runs in the main conversation. Agents do not call each other:
they return their report to the coordinator.

## 1. Who does what

| Agent | Does | Never does |
|---|---|---|
| `feature-plan-writer` | Writes and fixes `spec.md` (technical design) and `tasks.md` (stages) | Touch library code |
| `feature-plan-reviewer` | Reviews the plan against the requirements and the real code. Leaves a report | Edit the plan; touch code |
| `feature-implementer` | Implements **one** stage of `tasks.md` | Write tests; change the plan without saying so; make commits |
| `feature-code-reviewer` | Reviews what was implemented and brings the documentation up to date | Fix library code (sends it back to the implementer) |
| `feature-tester` | Writes and runs the stage's tests and writes the manual test steps | Fix library code (sends it back to the implementer) |

The coordinator (the main conversation) is the only one that talks to the user, decides whether a step is repeated,
and makes the commits.

## 2. Folder of each piece of work

```
agent-os/specs/<YYYY-MM-DD>-<slug>/
  planning/requirements.md       product requirements (user decisions: ✅ / 💡 / ❓)
  spec.md                        technical design
  tasks.md                       stages, with their status
  reviews/plan-review-<n>.md     reports from feature-plan-reviewer
  reviews/stage-<k>-code-review-<n>.md
  reviews/stage-<k>-tests-<n>.md
```

- `<n>` is the review round (1, 2, ...).
- `<k>` is the stage number in `tasks.md`.
- Reports are never deleted: they are the history.

## 3. Format of the reports returned to the coordinator

Every agent ends with this block, in this order:

1. **Result**: `DONE`, `WITH REMARKS` or `BLOCKED`.
2. **Findings**, numbered, each with:
   - severity (`blocking`, `important`, `minor`);
   - file:line;
   - what is wrong and why;
   - what it proposes.
3. **Questions for the user.** Only product or judgment questions, never ones that reading the code answers. Each with options and a recommendation.
4. **Files touched.**

## 4. Project rules (not negotiable)

- Read `AGENTS.md` and follow it:
  - plain React inside the library; no dependency on Next or `next-intl`;
  - functions, never classes;
  - strict TypeScript;
  - the core (`src/core`) never imports React; React code lives in `src/react`;
  - public exports go through the package `exports` map only;
  - files in kebab-case; interfaces, types and constants never live in logic files:
    group code by topic (`src/core/<topic>/`), and give each topic its own `types/` and `constants/` folders, one
    file per concept, kebab-case; logic files contain only functions (same for `src/react`).
- **Public API:** every change to an export, a hook signature, a CSS variable, a `data-*` attribute or an `ls-*`
  class is a public change. Flag it in the report, and follow semver (`0.x` until the API is stable).
- **Styling:** follow the layers in `agent-os/plan.md`. Visual values come from `--ls-*` variables generated from
  `tokens.json`. Never edit generated files by hand.
- **Text:** the library has no built-in language. Text comes in through props or `resolveLabel`. Demo text is in
  English.
- **Privacy:** never copy Lanzate source code as is, and never write internal data (routes, table or model names,
  prices, customers, personal data, keys, internal URLs) in code, tests, docs or reports. Demo data is invented.
  Reviewers run the privacy check from `agent-os/audit-template.md`, section 10.
- **Tests:**
  - run them with `bun test`; filter by file: `bun test <file>`;
  - tests that touch the DOM use a DOM test environment, not a real browser;
  - cover layouts, focus, scope conflicts and SSR-safe behavior for anything in the core.
- **Verification:**
  - run `bunx tsc --noEmit` and the linter;
  - run `bun run build` when the change touches exports or packaging.
- **Do not start a dev server** (the user may already have one) and **do not drive the browser**: the user does the
  manual testing, with exact steps.
- **Git:**
  - agents do not make commits;
  - commits are authored only by the owner; no `Co-Authored-By` and no "generated with" line (the `commit-msg`
    hook rejects them);
  - never `git add -A`, `git stash` without restoring, `reset --hard` or `checkout --` on files that are not yours;
  - several sessions may share this checkout.
- **Scope:** do only what the stage asks for. Anything found on the way is noted as a finding, not fixed.
- **Language:** everything in the repo is in English: documents, code, comments and reports.

## 5. Statuses in `tasks.md`

Each stage has a `Status:` line with one of these values:
- `pending`
- `in implementation`
- `in review`
- `in tests`
- `ready for manual QA`
- `ready for owner approval` (reviewed and tested; waiting for the owner before the commits)
- `done (<date>, <commit>)`

Task checkboxes (`- [ ]` / `- [x]`) are ticked by the implementer. The reviewer verifies them.
