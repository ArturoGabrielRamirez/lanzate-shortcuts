# lanzate-shortcuts

[English](README.md) · [Español](README.es.md)

![status: pre-release](https://img.shields.io/badge/status-pre--release-orange)
![license: MIT](https://img.shields.io/badge/license-MIT-blue)
![made by Lanzate](https://img.shields.io/badge/made%20by-Lanzate-black)

Keyboard shortcuts for React, with one registry behind everything. You register a shortcut once, and the
contextual bar, the inline hints and (later) the help dialog are generated from that registry. Hints never drift
away from the handlers.

> **Status: pre-release.** Nothing is published to npm yet and the API will change. This repository currently
> holds the project skeleton and the plan. Follow `agent-os/plan.md` for the roadmap.

## Planned for 0.1.0

- `useShortcut(keys, handler, { label, scope, enabled })`: registers the shortcut and publishes it to the registry.
- Scopes with priorities and conflict detection (for example, an open modal wins over the page).
- Three hint modes, persisted: `bar` (contextual bar), `inline` (next to the element) and `disabled`.
- Plain React (18 and 19), no Next.js and no i18n library required. Text comes through props or an optional
  `resolveLabel`.
- A framework-agnostic core (`lanzate-shortcuts`) and a React adapter (`lanzate-shortcuts/react`).
- Headless by default. Components expose `data-slot` and `ls-*` classes, and the default `industrial` theme is a
  single `theme.css` driven by `--ls-*` CSS variables. Tailwind is not required.
- Accessible: semantic `<kbd>`, `aria-keyshortcuts`, and `disabled` mode leaves no trace in the DOM.

## Install

Not published yet. Once it is:

```bash
bun add lanzate-shortcuts
```

## Development

Requirements: [Bun](https://bun.sh) and Node 22 or newer.

```bash
bun install
bun run setup:hooks   # enables the commit-msg hook in .githooks
bun test              # tests (happy-dom)
bun run typecheck
bun run lint
bun run build         # ESM + CJS + types in dist/
```

Branches follow `feature|fix|refactor|docs|chore/<description>` and open pull requests into `dev`. Commits follow
[Conventional Commits](https://www.conventionalcommits.org). See `AGENTS.md` for the full rules.

## How this is built

Designed and decided by the author. Implemented and reviewed with AI assistance (Claude Code), and every change is
reviewed by a person before it is merged. The decisions, plan and reviews are public in `agent-os/`.

## License

[MIT](LICENSE).

Made by Lanzate.
