# Component composition patterns

## Overview

Composition over duplication: when components share structure, build them from a small base instead of copying markup. In this library it keeps the three hint modes consistent and lets users assemble their own variations.

## Core principles

- **Identify real duplication**: if two or more components share structure, extract a base. Do not abstract before the second use.
- **Props flexibility**: use `ReactNode` for content slots.
- **Composition over inheritance**: compose with children and props, never classes.
- **Keep the base small**: generic markup and `data-slot` hooks only.
- **Derived components add behavior**: the specific logic (a mode, a scope) lives in the derived component.

## When to use composition

### Use it for

- the hint renderings (inline badge, bar item, help row) that share the same key display;
- component variants that differ only in content or in a `data-mode`;
- compound components, where a parent shares state with its parts through context (for example a bar with items).

### Do not use it when

- a component is unique and has no variants;
- the abstraction needs more props than the duplication it removes;
- the pieces have different logic.

## Key patterns

### Base component with slots

```tsx
import type { ReactNode } from "react";

export interface HintRowProps {
  keys: ReactNode;
  label: ReactNode;
  className?: string;
}

export function HintRow({ keys, label, className }: HintRowProps) {
  return (
    <div data-slot="hint-row" className={cn("ls-hint-row", className)}>
      <span data-slot="hint-keys">{keys}</span>
      <span data-slot="hint-label">{label}</span>
    </div>
  );
}
```

### Derived component

```tsx
export function BarItem({ shortcut }: { shortcut: RegisteredShortcut }) {
  return <HintRow keys={<KeyCombo keys={shortcut.keys} />} label={shortcut.label} />;
}
```

### Compound component

Share state through a small context and export the parts as separate named components. Do not rely on component display names or child order.

## Best practices

- Name the slots with `data-slot` so users can target them from CSS.
- Keep the context value stable (memoize it) and keep its consumers few.
- Document every exported part: each one is public API.
