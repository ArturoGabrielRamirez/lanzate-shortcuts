# Visual components and theme: requirements

Phase 3 of `agent-os/plan.md`. Product decisions confirmed by the owner on 2026-12-06.
Legend: ✅ decided by the owner, 💡 proposal to confirm, ❓ open question.

## Goal

The visual layer on top of the headless core: a key hint, an element wrapper that shows a hint next to it, the
contextual bar, the mode toggle, and a `theme.css` generated from `tokens.json`. Scope is 0.1.0 option 1 of the
plan. The help dialog, SCSS/Tailwind outputs and the `minimal`/`shadcn` themes are not part of 0.1.

## Decisions

### Components
- ✅ `ShortcutHint`: renders one key combination in a semantic `<kbd>`, formatted for the platform (`⌘K` on Mac,
  `Ctrl+K` elsewhere, read through `usePlatform`). Can also be used on its own.
- ✅ `WithShortcut`: wraps any element and shows a hint next to it, conditionally and controlled by props.
- ✅ Hints choose by prop what they show: only the combination (`Shift+N`) or the label plus the combination
  (`Next  Shift+N`).
- 💡 Position relative to the element is a prop with a sensible default.
- ✅ Small screens are configurable (no fixed `hidden lg:inline-flex` as in the original project).
- ✅ `ShortcutBadge`, the contextual bar (reads the active shortcuts of the registry) and the mode toggle
  (`bar` / `inline` / `disabled`).
- ✅ `disabled` mode leaves no trace in the DOM.
- ✅ Accessibility: semantic `<kbd>`, `aria-keyshortcuts` where it applies.
- ✅ Hydration safe: components built on the existing hooks keep the server render equal to the first client render.

### Styling
- ✅ Layers as in the plan: headless parts, `data-slot` / `data-mode` / `data-size`, BEM classes `ls-*`, low
  specificity, no mandatory Tailwind.
- ✅ `tokens.json` (DTCG) compiled by Style Dictionary (devDependency only) to `theme.css` with `--ls-*` variables.
  Only `theme.css` for 0.1.
- ✅ Default theme `industrial`, based on Lanzate's look as it is today (rounded corners). Everything overridable
  with variables.
- ✅ First stage: a comparison page with 3 or 4 variants of the hint and the bar (current industrial, a more
  sober industrial, a minimal one, a shadcn-like one). The owner picks one before the theme is built.
- ✅ Not copied from Lanzate: source code as is. The look is rewritten with generic names.

### Dependencies
- ✅ No runtime dependency. UI SDK (`@ui-sdk/*`, beta, needs React 19, overlaps with our core) is NOT a dependency:
  it would break React 18 support and the zero-dependency rule. It stays as a reference and an optional skill for
  the owner's own work. Reconsider in 0.2 for arrow-key navigation of the bar or the help dialog.

## Constraints

- Rules of `AGENTS.md` apply: functions only, types and constants in their own folders, one file per
  responsibility, English everywhere, no co-author trailers.
- React 18 and 19 stay supported. Components live in `src/react` (or a topic folder inside it) and are exported
  from `lanzate-shortcuts/react`; the CSS ships as a separate file.
- Bundle: the core does not grow because of the components.

## Open questions

- 💡 Default position and small-screen behavior of the inline hint: the plan proposes them; the owner confirms at
  the plan checkpoint.
- ✅ Where the look comes from: the reference below. If it is not enough, the owner can run Lanzate locally for
  inspection, or the plan proposes its own industrial variant.

## Look reference

Read from the local Lanzate repo on 2026-12-06 with the owner's OK. Design values only; no code is copied and the
markup and class names are rewritten with the `ls-*` naming.

- Light surface: warm cream (about `oklch(95% 0.024 83)`), near-black text, coral-orange accent (about
  `oklch(0.68 0.18 35)`). Dark surface: warm near-black, slightly lighter accent.
- Base radius 0.625rem (10px), smaller steps for small elements. The look is rounded today.
- Key cap: monospace, semibold, 11px (12px for the larger size), 20px tall (24px larger), 6px horizontal padding,
  1px border at about half strength, muted background; the outline variant has a transparent background.
- Combo separator: a small muted `+` (or `/`) between caps.
- Contextual bar: a floating pill fixed at bottom center, translucent with blur, 1px border, soft shadow, a muted
  uppercase label on the left with a divider, entries separated by a middle dot.
- Corner badge: a 16px square with the key letter, bottom-right over the element, bordered.
- Hidden below the large breakpoint today; in the library this is configurable.
- Lanzate uses Geist Sans and Geist Mono. The library ships no fonts: a system mono stack by default and a variable
  to override it.

## Style decision (2026-12-07)

The owner picked variant A (industrial, matching the real app: brand colors, square toggle options, 4px for key caps and
buttons) in the stage 1 comparison page. If it ever differs from the app's final design, small adjustments to match are
expected when the library replaces the app's own components.
