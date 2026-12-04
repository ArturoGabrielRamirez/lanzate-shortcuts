## Tech stack

Reference for everyone working on `lanzate-shortcuts`. If something here changes, change it in the same pull request.

### Runtime and language
- **Language:** strict TypeScript (6.x). `tsup` needs the compiler API that TypeScript 7 does not ship, so the version is pinned until that changes.
- **Runtime:** Node `>=22` (`engines`). The library itself runs in the browser.
- **Package manager and scripts:** Bun.
- **Paradigm:** functions, never classes (enforced by ESLint).

### Library
- **Framework:** plain React, 18 and 19 (`peerDependencies: ^18.2.0 || ^19.0.0`). No Next.js and no `next-intl` inside the library.
- **Structure:** a framework-agnostic core (`src/core`, exported as `lanzate-shortcuts`) and a React adapter (`src/react`, exported as `lanzate-shortcuts/react`). The core never imports React.
- **Key engine:** small custom engine, zero runtime dependencies.
- **Styling:** headless components, `data-slot` / `data-mode` attributes, BEM `ls-*` classes and `--ls-*` CSS variables. Tailwind is optional. See `frontend/css.md`.
- **Tokens:** `tokens.json` (DTCG) compiled by Style Dictionary (a build-time devDependency, phase 3).

### Build and packaging
- **Build:** `tsup`, ESM and CJS with type declarations. `"use client"` only on the React entry.
- **Package checks:** `publint` and `@arethetypeswrong/cli` (`bun run check:package`).
- **Distribution:** npm first, with provenance. A shadcn registry is an extra for later.

### Testing and quality
- **Tests:** `bun test`, with `happy-dom` as an opt-in DOM (`tests/dom.ts`) and Testing Library for React.
- **Linting:** ESLint with `typescript-eslint`, plus the rules that keep React and Next out of the core.
- **Formatting:** Prettier.
- **Type checking:** `bun run typecheck` (library config and test config).

### Delivery
- **Hosting:** GitHub (public repository). Branches: `feature → dev → main`, both protected, merged by pull request.
- **CI/CD:** GitHub Actions on Node 22 and 24, and publishing on tag (phase 5).
- **Versioning:** manual `0.x` with `bun pm version` and a `CHANGELOG.md`. Conventional Commits.
