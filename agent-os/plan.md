# lanzate-shortcuts: master plan

Last updated: 2026-12-03 (open questions B1 to D5 closed). Living document: corrected as the owner clarifies things.

## What it is

A public keyboard-shortcuts library for React, extracted from the idea Arturo built in Lanzate.
Installed with `bun add lanzate-shortcuts`. What sets it apart from plain `react-hotkeys-hook`:

- **One registry.** `useShortcut(keys, handler, { label, scope, enabled })` registers the shortcut and publishes it
  to a registry. The contextual bar, the help dialog and the inline badges are generated from that registry. In
  Lanzate today the hints are hand-written constants kept apart from the handlers (905 lines in
  `features/global/constants/keyboard-shortcuts.ts`), and that is what does not scale.
- **Three hint modes**, persisted: `bar` (contextual bar), `inline` (next to the element) and `disabled`.
- **Adaptable styling** (see below), with Lanzate's industrial look as the default theme.

## Decisions made (confirmed by Arturo)

| # | Decision | Note |
|---|---|---|
| 1 | Horacio gave the OK; Arturo implements it and they share everything | Agreed outside this chat |
| 2 | Package name: `lanzate-shortcuts` | Free on npm (404, 2026-12-03). `@lanzate/shortcuts` is also free but needs ownership of the scope |
| 3 | The Lanzate brand is visible in the public repo on purpose | Mechanism decided in B1. **No explicit company data**, see "Privacy and brand" |
| 4 | The library is the source of truth; Lanzate consumes it later | Separate branch in the Lanzate repo, at the end |
| 5 | Plain React in v1; other frameworks later | Next, Vite and Remix work. No `next/navigation` or `next-intl` inside the library |
| 6 | Layered styling: headless + data attributes/BEM classes + theme.css with variables + themes; `industrial` by default | Works with Tailwind, hand-written CSS, Sass and BEM |
| 7 | Text: `label` is a string, plus an optional resolver (`resolveLabel`) | In Lanzate the label is an i18n key that each component runs through `t()`. The library knows nothing about i18n |
| 8 | Distribution: npm package first; shadcn registry as an extra "if it does not take too long" | |
| 9 | Scope of 0.1.0 is option 1, no help dialog | Decided 2026-12-03, see "Scope" |
| 10 | AI use is documented openly (see "AI transparency"). Commits are authored only by Arturo's account | `commit-msg` hook in `.git/hooks` rejects AI co-author trailers |
| 11 | **English for everything in the repo**: commits, branch names, code comments, docs, specs, reviews. README in English plus `README.es.md` | The working conversation can stay in Spanish |

## AI transparency

The repo records openly that it is built with AI assistance, because it shows the owner's work and reasoning:

- The README has a short "How this is built" section: designed and decided by Arturo, implemented and reviewed with
  AI assistance (Claude Code), every change reviewed by a person.
- `AGENTS.md` and `agent-os/` (plan, specs, reviews, audits) are tracked and public. They show the decisions.
- `.claude/` stays ignored until its agents and skills are translated and cleaned of Lanzate references (see the
  checklist at the end). Then publishing it is an open choice (D3).
- No co-author trailers or "generated with" lines: the disclosure lives in the README, not in each commit.

## Privacy and brand

The brand can show; the company's internal data cannot.

- **OK to show:** the name "Lanzate", the visual identity and the industrial theme, a "Made by Lanzate" mention.
- **Never publish:** Lanzate source code copied as is, internal routes, table or model names, prices and commission
  rates, customer or store data, the legal entity and its documents, roadmap, metrics, Horacio's or any other
  person's personal data, keys and internal URLs.
- Anything taken from Lanzate is rewritten with generic names. Demo data is invented (for example "Coffee shop"),
  never real. The `.git` history starts clean: nothing is imported from the Lanzate repo.
- Before every release, run a search of the repo for `lanzate` (and for internal terms such as `pos`, `store`,
  `subdomain`, `supabase`, `prisma`) and review each hit.

## Styling: layers

1. **Headless**: hooks, registry and store. No CSS.
2. **Components styleable from outside**: `data-slot`, `data-mode`, `data-size` and stable BEM-style classes
   (`ls-kbd`, `ls-kbd--sm`). No mandatory Tailwind, and low specificity.
3. **Agnostic tokens** (the style-dictionary idea): a `tokens.json` (DTCG format) is the source of truth and Style
   Dictionary compiles it to:
   - `theme.css` with CSS variables (`--ls-kbd-bg`, `--ls-radius`, ...): 0.1
   - `tokens.scss` for Sass, `tailwind.css` (Tailwind v4 `@theme`) and `tokens.ts`: 0.2
   Style Dictionary is only a build-time devDependency; it is not shipped to users.
4. **Themes**: `industrial` (Lanzate's, default), then `minimal` and `shadcn`. Any of them is overridden with variables.

## Audit of what exists today (what is NOT ported as is)

Findings from reading the Lanzate code; each one is a design decision for the library:

- `use-keyboard-shortcuts.ts` (460 lines) has POS, profile and store logic written by hand (`isInPos`,
  `onCheckout`, ...). In the library it is replaced by scopes registered with `useShortcut`.
- **Conflicts between scopes**: key `1` is registered twice (profile and dashboard/store) and `b` in both POS and
  profile. Today this is handled with `if (!isInX) return`. The registry must detect and resolve conflicts by scope
  and priority.
- Hacks with `document.querySelector('[data-pos-search-container] input')` to avoid overriding an input. They become
  a generic per-shortcut option (`ignoreWhenFocusWithin`).
- `modalDepth` blocks shortcuts while a modal is open. It becomes a scope stack (the open modal wins).
- Fixed `hidden lg:inline-flex` (hints disappear on mobile). It must be configurable.
- Fixed persistence key (`keyboard-shortcuts-storage`) and a persisted zustand store: with SSR there is a risk of
  hydration mismatch. The library must solve it (stable initial hint mode, read storage after mount) and let the
  storage be swapped.
- Key labels: today a literal `Ctrl`/`B`. It must show `⌘` on Mac and `Ctrl` elsewhere.
- Spanish mnemonics (K for "klave"): that is Lanzate content and does not belong in the library.
- Accessibility: `aria-keyshortcuts`, semantic `<kbd>`, and `disabled` mode must leave no trace in the DOM.
- Key engine: `react-hotkeys-hook` as a peerDependency, or a custom engine. To decide (open question C3).

## Scope

**0.1.0, option 1 (recommended):** core (`useShortcut`, registry, scopes, mode store), `ShortcutHint`,
`ShortcutBadge`, `WithShortcut`, contextual bar, toggle, industrial `theme.css`.

**0.1.0, option 2:** the above plus the help dialog, tokens with Style Dictionary to SCSS/Tailwind and a `minimal` theme.

**0.2.0:** whatever is missing above, plus the shadcn registry and a demo site showing the three modes.

**Later:** Lanzate adopts the library; Vue/Svelte adapters if there is demand.

## Phases

1. Repo and skeleton: strict TypeScript, bun, tests, `tsup` build, exports, license, README (en + es).
2. Headless core + tests (registry, scopes, conflicts, modes, SSR-safe persistence).
3. Components + `tokens.json` to `theme.css` (industrial theme).
4. Demo (Next or Vite) with the three modes and GIFs for the README.
5. Publish `0.1.0` to npm with provenance; reserve the name earlier with `0.0.1` if needed.
6. Lanzate consumes the library (own branch in that repo).

## Decisions from the first review session (2026-12-03)

| # | Question | Decision |
|---|---|---|
| B1 | Brand | "Made by Lanzate" in README and demo, `author`/`homepage` in `package.json`, a README badge, the logo in the demo. No internal data |
| B2 | Repo owner | Under the `ArturoGabrielRamirez` user; can be transferred to an organization later |
| B3 | License | MIT. Brand and logo protected separately |
| B4 | Commit email | `107601763+ArturoGabrielRamirez@users.noreply.github.com` (set in this repo's git config). Both account emails are private on GitHub; they never appear in commits |
| C1 | Agnostic core | Yes. One package with subpaths: `lanzate-shortcuts` (core, no React) and `lanzate-shortcuts/react` (adapter) |
| C2 | Versions | React 18 and 19 (`peerDependency` `>=18`). Tailwind v4 only; the Tailwind output arrives in 0.2. Base CSS is plain and does not need Tailwind |
| C3 | Key engine | Small custom engine, zero runtime dependencies. Must be tested with non-QWERTY layouts (`event.key` vs `event.code`), IME and focus |
| C4 | Themes | One theme in 0.1: `industrial`, with Lanzate's look but kept minimal (few variables, not polished). Functionality comes first. Everything is overridable with `--ls-*` |
| C5 / #9 | Scope of 0.1.0 | Option 1, no help dialog (it goes to 0.2) |
| D2 | Commits and branches | Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, `test:`). Branches: `feature|fix|refactor|docs|chore/<description>` |
| D3 | `.claude/` | Stays ignored until translated and cleaned. `agent-os/` and `AGENTS.md` are tracked |
| D4 | Versioning | Manual `0.x` with `bun pm version`, a `CHANGELOG.md`, and publishing to npm with provenance from GitHub Actions when a tag is pushed |
| D5 | Branch flow | `feature/* -> dev -> main`, as in Lanzate. `main` only receives releases from `dev` |

**Working rule: small, ordered commits.** Never one big commit. Each commit is one logical step with a Conventional
Commit message, and each branch is a small, reviewable unit (see "Proposed next step").

## Risks and gaps found in the first review

- Tracked docs under `agent-os/` still hold internal data (a teammate's machine, a local database name and path,
  Prisma model names, the POS). They must be cleaned before they are committed (see the checklist).
- The `commit-msg` hook lives in `.git/hooks` and is not versioned. Move it to a tracked folder and set
  `core.hooksPath`, so it survives a clone.
- `agent-os/config.yml` still says `profile: next-js` and points to a path outside the repo.
- Still missing from the phases: GitHub Actions CI (needed for npm provenance), an npm account with 2FA, the
  `"use client"` directive in the `tsup` build, `sideEffects` for the CSS, `LICENSE`, `files` in `package.json`,
  `SECURITY.md` and `CONTRIBUTING.md`.
- The core is the delicate part: keyboard layouts, IME, focus and scope conflicts need real tests.

## Proposed next step

0. Clean the toolkit first (checklist below), so nothing internal is committed.
1. First commit, only after the cleanup: `chore: add agents guide and project plan` (`AGENTS.md`, `.gitignore`,
   `agent-os/plan.md`, and the cleaned `agent-os/` files, in separate commits if they are unrelated).
2. Create the public repo on GitHub from that local commit (`gh repo create ... --source . --push`), create `dev`.
3. Branch for phase 1: `feature/project-skeleton` from `dev` (TypeScript strict, bun, `tsup`, `bun test`, `LICENSE`,
   READMEs, hook in a tracked folder). Its own small commits: tooling config, build, license and README, hook.

## Open

- Nothing from B1 to D5 is open anymore. Decide when needed: the `lanzate` organization (later), and whether
  `.claude/` is published once cleaned (D3).

## Phase 1 notes (2026-12-03)

- TypeScript is pinned to 6.x. `tsup` generates declarations through the TypeScript compiler API, which TypeScript 7
  does not ship. Revisit when `tsup` supports it or the build moves to another tool.
- `package.json` has `"private": true` on purpose, so nothing is published by accident. Remove it in phase 5.
- The `"use client"` banner is only on the `react` entry; `tsup`'s `treeshake` option is off because it drops the
  directive.
- The `commit-msg` hook is now versioned in `.githooks/`. `bun install` enables it through the `prepare` script (`bun run setup:hooks` does the same by hand).
- Prettier is in (its own commit). `publint` and `@arethetypeswrong/cli` run with `bun run check:package`.
- `engines.node` is `>=22`. CI should run on Node 22 and 24 (phase 5).
- Copyright holder in `LICENSE` is the author only. Confirm with the co-founder before `0.1.0`.

## To adapt in the copied toolkit

The `feature-*` agents and `agent-os/standards` come from Lanzate: they are in Spanish and mention Prisma,
`*.dbtest.ts`, the admin's global components, es/en texts and `agent-os/refactor-log.md`. Before first use:

- [ ] Translate everything to English (agents, skill, commands, standards, templates).
- [ ] Remove Prisma, database and admin-UI references from `feature-implementer`, `feature-tester`,
      `feature-plan-writer`, `feature-plan-reviewer`, `feature-code-reviewer`.
- [ ] `feature-pipeline/SKILL.md` (mentions Prisma).
- [ ] `agent-os/standards/*`: drop Lanzate specifics; add public-API and semver rules.
- [ ] `.claude/commands/audit.md` (reviews `app/` and `prisma/`).
- [x] Remove internal data from `agent-os/standards/feature-pipeline.md` and `agent-os/audit-template.md`: both rewritten in English for a library (done 2026-12-03).
- [x] Fix `agent-os/config.yml` (done 2026-12-03).
- [ ] `agent-os/standards/frontend/*` and `global/tech-stack.md` are still generic Next/web examples: adapt them to a React library (fill in the stack, drop server-component examples).
- [ ] The `.claude` agents still use the Spanish report format (`LISTO`, `Estado:`) and must match the English one in `feature-pipeline.md`.
- [ ] No template may add a signature or a `Co-Authored-By` trailer.
- [ ] Add a "privacy check" step (see "Privacy and brand") to the plan reviewer and the code reviewer.
