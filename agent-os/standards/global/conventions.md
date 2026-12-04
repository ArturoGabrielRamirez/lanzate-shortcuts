## General development conventions

- **Code layout**: group by topic (`src/core/<topic>/`, `src/react/`). Interfaces, types and constants never live in logic files: each topic has its own `types/` and `constants/` folders, one file per concept in kebab-case, and logic files contain only functions. Private types are not exported from the barrel. Tests mirror the topic folders (`tests/core/<topic>/`).
- **File size and responsibilities**: one file per responsibility, not one per function and not one big file. Functions that change together and share helpers stay in the same file (private helpers stay with the code that uses them). Split a file when it mixes two responsibilities, when it passes about 200-300 lines, or when another module needs part of it. Plan the split up front for anything expected to grow (for example the registry), so files stay light, maintainable and scalable.
- **Branches**: `feature|fix|refactor|docs|chore/<description>`, in English, created from `dev`. `dev` and `main` are protected; everything goes in by pull request, even small changes.
- **Commits**: Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`), in English, small and ordered: one logical step each. Authored only by the owner's account, with no `Co-Authored-By` and no "generated with" line. The `commit-msg` hook rejects them.
- **Pull requests**: a clear description in English, one reviewable unit of work, merged by the owner.
- **Documentation**: keep `README.md` and `README.es.md` in step. Decisions live in `agent-os/plan.md` and in each spec.
- **Dependencies**: keep them minimal and justified. The core has zero runtime dependencies. React is a peer dependency, never bundled.
- **Public API and semver**: any change to an export, a signature, a CSS variable, a `data-*` attribute or an `ls-*` class is public. Stay on `0.x` until the API is stable, and note breaking changes in `CHANGELOG.md`.
- **Privacy**: never publish Lanzate source copied as is, internal routes, table or model names, prices, customer or store data, personal data, keys or internal URLs. Demo data is invented. The brand name may appear.
- **Secrets**: never commit `.env*` files, tokens or keys.
- **Before opening a pull request**: `bun run typecheck`, `bun run lint`, `bun run format:check`, `bun test` and, if packaging changed, `bun run build` and `bun run check:package` pass.
