# lanzate-shortcuts

[English](README.md) · [Español](README.es.md)

![status: pre-release](https://img.shields.io/badge/status-pre--release-orange)
![license: MIT](https://img.shields.io/badge/license-MIT-blue)
![made by Lanzate](https://img.shields.io/badge/made%20by-Lanzate-black)

Keyboard shortcuts for React, with one registry behind everything. You register a shortcut once, and the
contextual bar, the inline hints and (later) the help dialog are generated from that registry. Hints never drift
away from the handlers.

> **Status: pre-release.** Nothing is published to npm yet and the API will change. This repository currently
> holds the headless core and the React adapter (no visual components or themes yet). Follow `agent-os/plan.md` for
> the roadmap.

## Planned for 0.1.0

- `useShortcut(keys, handler, { label, scope, enabled })`: registers the shortcut and publishes it to the registry.
- Scopes with priorities and conflict detection (for example, an open modal wins over the page).
- Three hint modes, persisted: `bar` (contextual bar), `inline` (next to the element) and `disabled`.
- `ShortcutTooltip`: a hover and focus tooltip with a title and an optional shortcut; works in every hint mode; CSS
  positioning only (no collision handling, no portal).
- `ShortcutBar`: a floating contextual bar listing the active shortcuts in `bar` mode (nothing in the other modes);
  four positions, `inline` or `stacked` layout, and a `tone` option for full-contrast text.
- `ShortcutModeToggle`: a segmented control to switch the hint mode; it stays visible in `disabled`, works controlled
  or uncontrolled, and has no built-in text (`labels` prop).
- `ShortcutModeCycle` and `ShortcutModeSelect`: the same mode control as one button (keyboard, eye and struck-through
  keyboard icons drawn for this library, `icons` to replace them) and as a native select; all three stay in sync.
- Plain React (18 and 19), no Next.js and no i18n library required. Text comes through props or an optional
  `resolveLabel`.
- A framework-agnostic core (`lanzate-shortcuts`) and a React adapter (`lanzate-shortcuts/react`).
- Headless by default. Components expose `data-slot` and `ls-*` classes, and the default `industrial` theme is a
  single `theme.css` driven by `--ls-*` CSS variables. Tailwind is not required.
- Accessible: semantic `<kbd>`, `aria-keyshortcuts`, and `disabled` mode leaves no trace in the DOM.

## Core API

The core (`lanzate-shortcuts`) has no React and no DOM at import time. The React adapter
(`lanzate-shortcuts/react`) is a thin layer over it. Everything below is public API from `0.1.0` and the API can
still change while the package is `0.x`.

### Register shortcuts

```tsx
import { useShortcut } from "lanzate-shortcuts/react";

function Toolbar() {
  useShortcut("mod+k", () => openSearch(), { label: "Open search" });
  useShortcut("mod+s", () => saveDraft(), { label: "Save draft", enableInInputs: true });
  return null;
}
```

- `mod` is Cmd on macOS and Ctrl elsewhere. It is resolved only when matching or displaying.
- `label` is optional plain text. The hint components and the help dialog, planned for phase 3, will read it from
  the registry; text never has a built-in language. `resolveLabel` can translate it (see below).
- A shortcut is registered in an effect, so nothing is registered while rendering on the server.
- An invalid `keys` string throws from the effect, so the nearest error boundary sees it. Key sequences (`"g i"`)
  are not supported yet.
- Outside React, use `createShortcutRegistry()` and `registry.register(keys, handler, options)`.

### Scopes and modals

```tsx
import { useShortcut, useShortcutScope } from "lanzate-shortcuts/react";

function ConfirmDialog() {
  useShortcutScope("dialog", { exclusive: true });
  useShortcut("escape", () => closeDialog(), { scope: "dialog", label: "Close" });
  return null;
}
```

A shortcut fires only while its scope is reachable. The most recently pushed scope is checked first, and a key that
matches nothing falls through to the scope below. An `exclusive` scope stops that fall-through: while the dialog is
open, page shortcuts (global included) do not fire and are not listed. In one scope, the last registered shortcut
wins when two use the same combination (a warning is printed in development).

### Hint modes

`useHintMode()` returns `[mode, setMode]` with `mode` one of `"bar"`, `"inline"` or `"disabled"`. The choice is
persisted in `localStorage` (key `lanzate-shortcuts:hint-mode`). `disabled` is meant to hide hints only; it does not
turn the shortcuts off. `useShortcuts()` lists the shortcuts that can fire now (`{ activeOnly: false }` lists all of them),
and `usePlatform()` returns `"mac"` or `"other"` for display.

### Server rendering

All state hooks are SSR safe and hydration safe. On the server and in the hydration render, `useHintMode` returns
the default mode (`bar`), `usePlatform` returns `"other"` and `useShortcuts` returns one stable empty array. The
stored mode is read after mount and, if it differs, the component re-renders. Nothing reads `window`, `document` or
`localStorage` during render. A client-only root (no server markup) has nothing to match, so `usePlatform` shows
the registry's platform from the first render; only hydration starts from `"other"`.

### Configuration and the default registry

Without a provider, hooks use one process-global default registry. **The default registry cannot be configured.**
To use `resolveLabel`, `hintMode.storageKey`, `hintMode.storage`, `warnings` or `platform`, create a registry and
pass it to the provider:

```tsx
import { createShortcutRegistry } from "lanzate-shortcuts";
import { ShortcutProvider } from "lanzate-shortcuts/react";

const registry = createShortcutRegistry({
  resolveLabel: (label) => translate(label),
  warnings: false,
});

<ShortcutProvider registry={registry}>{children}</ShortcutProvider>;
```

On a server, the default registry is shared across requests. It stays empty because shortcuts are registered in
effects, which never run on the server.

Conflict warnings use `warnings: "auto"` by default: they are on unless `process.env.NODE_ENV` is
`"production"`, and they are also off when `process` does not exist. Bundlers such as Next and webpack replace that
expression. In Vite, where `process` may not exist, pass `warnings: true` (or `false`) explicitly.

### How keys are matched

By default a shortcut matches `event.key` (what the keycap produces), not the physical position.

- Write the symbol people see: `"?"`, not `"shift+/"`. `"shift+/"` only fires where `/` is typed with Shift held.
  On a US keyboard, write `"!"` instead of `"shift+1"`.
- `+` is written `plus` and `,` is written `comma` (`"mod+comma"`).
- For position-based shortcuts, use `matchBy: "code"`. On macOS, Option changes `event.key`, so `"alt+k"` does not
  match by key: use `matchBy: "code"` for Alt shortcuts with letters or digits. Symbols outside a small US position
  table cannot be used with `matchBy: "code"`; register throws.
- IME composition never fires a shortcut, and AltGr (reported as Ctrl+Alt on Windows) does not count as Ctrl+Alt.

### Typing and focus

Shortcuts do not fire while focus is in a text-like field: a `textarea`, a `select`, a `contenteditable` element, or
an `input` that is not a button, checkbox, radio, range, color, file, image, submit or reset. Checkboxes, radios,
buttons and ranges keep their shortcuts. Use `enableInInputs: true` to opt in, and `ignoreWhenFocusWithin` (one CSS
selector or a list) to skip a container.

Focus checks stop at a shadow root: an editable host outside the shadow tree is not seen from inside it.
`composedPath()[0]` covers the common retargeting case, so a field inside a shadow tree is still detected.

### Effect order and timing

- Effects run children first. Inside one scope, a parent that registers the same combination as its child wins,
  because it registers later. Changing `keys`, `scope` or `matchBy` re-registers the shortcut with a new, higher
  order, which can flip the winner between two mounted components. When two components need the same combination,
  put them in different scopes.
- A new `handler` on every render does not re-register: the registered function calls the latest one. The latest
  handler is stored in a passive effect, so a `keydown` that arrives between a commit and its passive effects still
  sees the previous handler.
- A held key of a matched shortcut calls `preventDefault` but runs the handler once, unless `allowRepeat` is true.

### Public exports

`lanzate-shortcuts`

- Values: `parseKeys`, `isShortcutParseError`, `detectPlatform`, `formatShortcut`, `getKeyParts`,
  `getAriaKeyShortcuts`, `GLOBAL_SCOPE`, `createShortcutRegistry`, `getDefaultShortcutRegistry`, `HINT_MODES`,
  `isHintMode`, `createLocalStorageAdapter`, `createMemoryStorage`, `createHintModeStore`.
- Types: `Platform`, `KeyCombo`, `ParsedShortcut`, `ShortcutParseError`, `FormatOptions`, `ShortcutKeyEvent`,
  `ShortcutOptions`, `ShortcutHandler`, `ShortcutEntry`, `ShortcutHandle`, `ShortcutPatch`, `PushScopeOptions`,
  `ShortcutWarning`, `ShortcutRegistryOptions`, `ShortcutRegistry`, `HintMode`, `HintModeStorage`,
  `HintModeStoreOptions`, `HintModeStore`.

`lanzate-shortcuts/react`

- `ShortcutProvider`, `useShortcutRegistry`, `useShortcut`, `useShortcutScope`, `useShortcuts`, `useHintMode`,
  `usePlatform`.
- Types: `ShortcutProviderProps`, `UseShortcutScopeOptions`, `UseShortcutsOptions`, `UseHintModeResult`.

## Install

Not published yet. Once it is:

```bash
bun add lanzate-shortcuts
```

## Development

Requirements: [Bun](https://bun.sh) and Node 22 or newer.

```bash
bun install   # also enables the commit-msg hook (.githooks)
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
