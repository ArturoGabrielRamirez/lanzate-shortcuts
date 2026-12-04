# Headless core: requirements

Phase 2 of `agent-os/plan.md`. Product decisions confirmed by the owner on 2026-12-03.
Legend: ✅ decided by the owner, 💡 proposal to confirm, ❓ open question (none left).

## Goal

A framework-agnostic core that registers shortcuts, decides which one fires for a key press, keeps the hint mode,
and a thin React adapter on top of it. Everything the contextual bar, the inline hints and the help dialog need
later is read from one registry. No visual components yet (phase 3).

## Decisions

### Registering a shortcut
- ✅ A shortcut is written as a string with a single combination: `"mod+k"`, `"shift+/"`, `"escape"`.
- ✅ `mod` means `⌘` on Mac and `Ctrl` elsewhere.
- ✅ Key sequences (`"g i"`) are not in 0.1. The format must not block adding them later without breaking changes.
- ✅ Registration takes at least `label` (string), `scope` and `enabled`. `label` is plain text; an optional
  `resolveLabel` lets the app translate it. The library knows nothing about i18n.
- ✅ Core API is framework-agnostic; the React hook is `useShortcut(keys, handler, options)` and is only an adapter.

### Matching keys
- ✅ The pressed key is compared with `event.key` by default (what the person sees on the keycap, on any layout).
- ✅ A shortcut can opt in to `event.code` (physical position) with an option.

### Conflicts
- ✅ Two active shortcuts with the same combination in the same scope: the last registered wins.
- ✅ In development a warning names both shortcuts. In production there is no noise.

### Scopes
- ✅ Scopes form a stack. The innermost active scope wins; if it has no match for the pressed key, the press falls
  through to the scope below.
- ✅ This replaces the `modalDepth` and the `if (!isInX) return` checks of the original project.
- ✅ A global scope always exists at the bottom of the stack.

### Typing in form fields
- ✅ Shortcuts do not fire while focus is in an `input`, `textarea`, `select` or `contenteditable` element.
- ✅ A shortcut can opt in (for example `enableInInputs`) for cases like `mod+enter` or `escape`.
- ✅ A generic per-shortcut option (`ignoreWhenFocusWithin`) covers custom containers. It replaces the
  `querySelector` hacks of the original project.

### Registry
- ✅ A default global registry works with no provider.
- ✅ `createShortcutRegistry()` creates an isolated one (tests, SSR, several apps on a page), passed to an optional
  provider.

### Hint mode and persistence
- ✅ Three modes: `bar`, `inline`, `disabled`. Default is `bar`.
- ✅ The mode is persisted in `localStorage` under a configurable key. The storage is swappable through a small
  `get`/`set` interface.
- ✅ The first render uses the stable default; storage is read after mount, so SSR does not cause a hydration
  mismatch.
- ✅ If storage is unavailable (private mode, quota), the mode lives in memory and nothing breaks.

### Browser behavior
- ✅ When a shortcut matches, `event.preventDefault()` is called by default. A per-shortcut option turns it off.

## Constraints (from the plan and AGENTS.md)

- ✅ `src/core` never imports React. React code lives in `src/react`.
- ✅ Zero runtime dependencies in the core. No Next, no `next-intl`.
- ✅ Functions, never classes. Strict TypeScript. English everywhere.
- ✅ Everything exported is public API and follows semver (`0.x` until stable).
- ✅ Key labels shown to people use `⌘` on Mac and `Ctrl` elsewhere; the core exposes what is needed to render them.
- ✅ Accessibility groundwork: the registry exposes enough for `aria-keyshortcuts` and for a `disabled` mode that
  leaves no trace.
- ✅ Demo data and labels are invented and generic. Nothing from Lanzate is copied.

## Proposals to confirm

- 💡 This work covers: key parser and matcher, registry, scope stack, hint-mode store with the storage interface,
  and the React adapter (`useShortcut`, a hook to read and set the mode, an optional provider). No components.
- 💡 The registry can be listed and subscribed to, so phase 3 components and a future help dialog can render from it.
- 💡 Tests cover non-QWERTY layouts, IME composition, key repeat, unmount during a press, nested scopes and
  conflicts, typing in inputs, SSR-safe behavior and cleanup.

## Left to the technical spec

These are design details for `feature-plan-writer`, not product questions:
- exact option names and TypeScript types;
- how development-only warnings are detected without depending on a bundler or on `process`;
- how the single document listener is attached and shared across registries;
- how a key string is parsed, normalized and displayed per platform;
- how the work is split into stages and branches.

## Out of scope

- Visual components, themes and `theme.css` (phase 3).
- Key sequences, a help dialog, a demo site and the shadcn registry.
- Adapters for Vue or Svelte.
