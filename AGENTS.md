# AGENTS.md

Guide for agents working in this repo. Full plan and decisions: `agent-os/plan.md`.

## What it is

`lanzate-shortcuts`: a public keyboard-shortcuts library for React (inline hints, contextual bar and a disabled
mode). Installed with `bun add lanzate-shortcuts`. It is the source of truth: Lanzate consumes it later.

## Rules that are not negotiable

- **Language: English for everything in the repo.** Commits, branch names, code, comments, docs, specs, reviews and
  tasks. The README is in English, with a Spanish version in `README.es.md`. The chat with the owner may be in Spanish.
- **Authorship**: commits are authored only by the owner's account (`ArturoGabrielRamirez`). No `Co-Authored-By`
  trailer and no "generated with" line in commits or PRs. A `commit-msg` hook rejects them; do not bypass it.
- **AI use is disclosed in the README** ("How this is built"), not in each commit. Keep that section accurate.
- **Privacy: the brand can show, internal company data cannot.** Never publish Lanzate source code copied as is,
  internal routes, table or model names, prices, commission rates, customer or store data, legal documents,
  roadmap, metrics, personal data, keys or internal URLs. Rewrite anything taken from Lanzate with generic names;
  demo data is invented. Details in `agent-os/plan.md`, section "Privacy and brand".
- **No dependency on Next or `next-intl`** inside the library (plain React). Text comes in through props or the
  optional `resolveLabel`.
- **Functions, never classes.**
- **Types and constants live apart from logic**: group code by topic (`src/core/keys/`, `src/core/registry/`,
  `src/react/`); each topic has its own `types/` and `constants/` folders, one file per concept in kebab-case, and
  logic files contain only functions. Private types are not exported from the barrel.
- **Before implementing**: analyze, propose a branch and wait for the owner's OK. Ask instead of guessing.
- Branches in English and descriptive, with a `fix|feature|refactor/` prefix (to confirm, plan D2).

## Stack

Bun, strict TypeScript, React, tsup (build), tests with `bun test`, Style Dictionary for the tokens (devDependency).

## Styling

Headless + `data-slot`/`data-mode` + BEM classes `ls-*` + `theme.css` with `--ls-*` variables generated from
`tokens.json`. The `industrial` theme is the default. No mandatory Tailwind inside the components.

## Models

Sonnet by default. Fable or Opus only with the owner's explicit OK for each launch.
