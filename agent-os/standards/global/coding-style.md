## Coding style

- **Functions, never classes**: enforced by ESLint. Use plain functions, closures and factory functions.
- **Strict TypeScript**: no `any` without a comment explaining why. Prefer `unknown` and narrowing.
- **Consistent naming**: files in kebab-case, types and components in PascalCase, functions and variables in camelCase.
- **Meaningful names**: descriptive names that reveal intent; avoid abbreviations and single-letter variables except in narrow contexts.
- **Small, focused functions**: one task each, for readability and testability.
- **Automated formatting**: Prettier decides. Run `bun run format` and do not argue style in reviews.
- **Remove dead code**: delete unused code, commented-out blocks and imports.
- **No backward-compatibility code unless required**: before 1.0 the API may change; record breaking changes in the changelog instead of keeping old paths alive.
- **DRY, but not early**: extract shared logic once there are two real uses.
- **Public surface is deliberate**: export only what is meant to be public, from the entry points.
- **English everywhere**: code, comments, docs, commits and branch names.
