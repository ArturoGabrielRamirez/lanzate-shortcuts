# React components in the library

## Overview

The library ships plain React components and hooks. They run in any React 18 or 19 setup (Next, Vite, Remix), so they never assume a framework, a router or a data layer. The framework-agnostic logic lives in `src/core`; components live in `src/react` and only adapt it.

**Why this matters**: users style, translate and compose these components inside apps we know nothing about. Small, predictable, headless components are easier to adopt and to override.

## Core principles

- **Core has no React**: logic that does not need React goes in `src/core`. `src/react` imports the core, never the other way round.
- **Client entry**: `src/react` is built with a `"use client"` banner. Do not add the directive file by file.
- **Headless first**: a component renders the minimum markup and exposes `data-slot`, `data-mode` and `ls-*` classes. Visual choices belong to the theme.
- **No framework imports**: no `next/*`, no `next-intl`, no router. Text comes through props or an optional `resolveLabel`.
- **Props types**: export a named `...Props` type next to the component, and export it from the entry point if users may need it.
- **Forward what users expect**: accept `className` and spread the remaining props on the root element. Forward `ref` where the element is focusable or measurable.
- **Functions, never classes**.

## Key patterns

### 1. A component is a thin layer over a hook or the core

```tsx
// src/react/shortcut-hint.tsx
import type { ShortcutHintProps } from "./types";

export function ShortcutHint({ keys, className, ...rest }: ShortcutHintProps) {
  return (
    <kbd data-slot="hint" className={cn("ls-kbd", className)} {...rest}>
      {keys}
    </kbd>
  );
}
```

The component does not decide colors, sizes or breakpoints. Those come from `--ls-*` variables and the `data-*` attributes.

### 2. Effects clean up after themselves

Every listener, registration and timer created in an effect is removed in its cleanup. A hook that registers a shortcut unregisters it on unmount and when its inputs change. Keep handlers fresh through a ref, so a new callback does not re-register the shortcut.

### 3. Nothing browser-only during render

Do not read `window`, `document`, `navigator` or storage while rendering. Read them in an effect, or behind an SSR-safe helper, so the first client render matches the server render. For persisted state, start from a stable default and apply the stored value after mount.

### 4. Disabled means absent

When a mode is `disabled`, the component renders nothing and leaves no attributes, listeners or empty wrappers in the DOM.

### 5. Controlled and uncontrolled

For state users may want to own (such as the hint mode), accept an optional controlled value and change callback, and fall back to internal state.

## Common pitfalls

- **Importing React into `src/core`**: ESLint blocks it; do not work around it.
- **Reading browser APIs at render time**: breaks SSR and causes hydration mismatches.
- **Hard-coded visuals**: colors, sizes and `hidden lg:inline-flex`-style breakpoints belong to the theme or to configuration, not to the component.
- **Stale closures in handlers**: use a ref for the latest handler.
- **Leaking registrations**: always return a cleanup.
- **Requiring Tailwind**: components must work with plain CSS.
- **Public surface by accident**: anything exported from an entry point is public API and follows semver.
