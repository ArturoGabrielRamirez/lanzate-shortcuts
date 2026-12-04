# Styling and theming

## Overview

The library styles itself in layers, so it works with Tailwind, hand-written CSS, Sass or BEM, and none of them is required. The source of truth for the default look is `tokens.json`; the compiled `theme.css` is generated and never edited by hand. The full design is in `agent-os/plan.md`, section "Styling: layers".

## The layers

1. **Headless**: hooks, registry and store. No CSS at all.
2. **Styleable components**: stable `data-slot`, `data-mode` and `data-size` attributes and BEM-style `ls-*` classes (`ls-kbd`, `ls-kbd--sm`). Low specificity, so users override without `!important`.
3. **Tokens**: `tokens.json` (DTCG format) compiled by Style Dictionary into `theme.css` with `--ls-*` variables (`--ls-kbd-bg`, `--ls-radius`, ...). Sass, Tailwind v4 and TypeScript outputs come in 0.2.
4. **Themes**: `industrial` is the default, deliberately minimal (a few variables, not polished). Other themes come later. Any theme is overridden with variables.

## Core principles

- **Variables for every visual value**: colors, spacing, radius, font, z-index and motion come from `--ls-*` variables, never from literals in component CSS.
- **Stable hooks are public API**: renaming a `data-slot`, a `data-mode` value, an `ls-*` class or a variable is a breaking change.
- **Low specificity**: one class selector, no IDs, no `!important`, no deep descendant chains. Wrapping the library's rules in a CSS cascade layer, so any user rule wins, is an option to decide in the theme spec (not decided yet).
- **No framework required**: do not use Tailwind classes, `@apply` or `cn()` helpers in published CSS or markup.
- **No inline styles** for anything a user may want to change.
- **Respect user preferences**: honor `prefers-reduced-motion`, `prefers-color-scheme` and `forced-colors` (high contrast).
- **Responsive by configuration**: whether hints show on small screens is an option or a variable, never a hard-coded breakpoint.
- **Generated files are generated**: change `tokens.json`, then rebuild.

## Key patterns

### Markup exposes hooks, theme decides the look

```tsx
<kbd data-slot="kbd" data-size="sm" className="ls-kbd ls-kbd--sm">
  ⌘K
</kbd>
```

### CSS uses variables with sensible fallbacks

```css
.ls-kbd {
  background: var(--ls-kbd-bg);
  border-radius: var(--ls-radius);
  color: var(--ls-kbd-fg);
}
.ls-kbd--sm {
  padding: var(--ls-space-1) var(--ls-space-2);
}
```

### A user overrides with variables, or with their own classes

```css
:root {
  --ls-kbd-bg: #f4f4f5;
  --ls-radius: 4px;
}
```

## Common pitfalls

- **Hard-coded colors or sizes** in component CSS.
- **Raising specificity** to win a fight instead of lowering it at the source.
- **Depending on global resets**: the components must look right without the host app's CSS.
- **Shipping a side effect**: CSS files are the only `sideEffects`; keep it that way.
- **Editing `theme.css` directly**: it will be overwritten on the next build.
