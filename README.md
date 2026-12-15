# lanzate-shortcuts

[English](README.md) · [Español](README.es.md)

![status: pre-release](https://img.shields.io/badge/status-pre--release-orange)
![license: MIT](https://img.shields.io/badge/license-MIT-blue)
![made by Lanzate](https://img.shields.io/badge/made%20by-Lanzate-black)

Keyboard shortcuts for React, with one registry behind everything. You register a shortcut once, and the
contextual bar, the inline hints and (later) the help dialog are generated from that registry. Hints never drift
away from the handlers.

> **Status: pre-release.** Nothing is published to npm yet (the package is `0.0.0` and private) and the API will
> change. This repository holds the headless core, the React adapter, eight visual components and the default
> `industrial` theme. Follow `agent-os/plan.md` for the roadmap.

## Contents

- [Install](#install)
- [Quick start](#quick-start)
- [Components](#components)
- [Mode controls](#mode-controls)
- [Placement for `WithShortcut`](#placement-for-withshortcut)
- [Tooltip](#tooltip)
- [Contextual bar](#contextual-bar)
- [Accessibility](#accessibility)
- [Theming](#theming): [CSS variables](#css-variables), [dark mode](#dark-mode), [brand contrast exception](#brand-contrast-exception), [icons](#icons)
- [Behavior notes](#behavior-notes): [touch devices](#touch-devices), [text and i18n](#text-and-i18n), [layout shift](#layout-shift), [block children](#block-children)
- [Known limits](#known-limits)
- [Deferred](#deferred)
- [Bundle sizes](#bundle-sizes)
- [Core API](#core-api)
- [Development](#development), [How this is built](#how-this-is-built), [License](#license)

## What is in 0.1.0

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
- Accessible: semantic `<kbd>`, `aria-keyshortcuts`, and in `disabled` mode `WithShortcut` (default placement) and the
  bar leave no trace in the DOM. The standalone hint, badge, tooltip and the three mode controls always render.

## Install

Not published yet. Once it is:

```bash
bun add lanzate-shortcuts
# or: npm install lanzate-shortcuts
# or: pnpm add lanzate-shortcuts
```

React 18 or 19 is an optional peer dependency (the core in `lanzate-shortcuts` does not need it). Import the two
stylesheets once, for example in your root layout or entry file:

```ts
import "lanzate-shortcuts/theme.css"; // the --ls-* variables (industrial theme, light and dark)
import "lanzate-shortcuts/styles.css"; // the component rules, they only read those variables
```

They are two files on purpose: replace `theme.css` with your own variables, or skip it and define the `--ls-*`
variables yourself, without touching the component rules. Every rule in `styles.css` is wrapped in `:where()`, so it
has zero specificity and any class of yours wins without `!important`. Tailwind is not required.

## Quick start

```tsx
import "lanzate-shortcuts/theme.css";
import "lanzate-shortcuts/styles.css";
import {
  ShortcutBar,
  ShortcutModeToggle,
  WithShortcut,
  useShortcut,
} from "lanzate-shortcuts/react";

function App() {
  // The registry: one registration feeds the handler, the inline hint and the bar.
  useShortcut("mod+k", () => openSearch(), { label: "Open search" });

  return (
    <>
      {/* In `inline` mode the key caps show next to the button. */}
      <WithShortcut keys="mod+k">
        <button type="button" onClick={() => openSearch()}>
          Search
        </button>
      </WithShortcut>

      <ShortcutModeToggle aria-label="Shortcut hints" />
      {/* In `bar` mode (the default) the labelled shortcuts are listed here. */}
      <ShortcutBar label="Shortcuts" />
    </>
  );
}
```

No provider is needed to start: without one, the hooks use the default registry. Create your own registry and wrap
the app in `ShortcutProvider` when you need `resolveLabel` or other options (see [Core API](#core-api)).

`WithShortcut` only describes a shortcut, it does not register one. Register it with `useShortcut`, and the same
`keys` string in both places.

## Components

Eight components, all exported from `lanzate-shortcuts/react`. Everything below is public API from `0.1.0` (and can
still change while the package is `0.x`): the exports, the props, the `data-slot` and `data-*` attributes and the
`ls-*` classes.

| Component            | What it is                                                    | Follows the hint mode?  |
| -------------------- | ------------------------------------------------------------- | ----------------------- |
| `ShortcutHint`       | Key caps for one shortcut                                     | No, always renders      |
| `ShortcutBadge`      | A small square with only the main key                         | No, always renders      |
| `WithShortcut`       | Puts a hint next to (or on a corner of) an element            | Yes, only in `inline`   |
| `ShortcutTooltip`    | Hover and focus tooltip with a title and an optional shortcut | No, shows in every mode |
| `ShortcutBar`        | A floating bar listing the active shortcuts                   | Yes, only in `bar`      |
| `ShortcutModeToggle` | Segmented control to pick the mode                            | No, always renders      |
| `ShortcutModeCycle`  | One button that moves to the next mode                        | No, always renders      |
| `ShortcutModeSelect` | A native `<select>` to pick the mode                          | No, always renders      |

An invalid `keys` string throws while rendering, so the nearest error boundary sees it. Every component that renders
an element forwards its extra props to it and appends your `className` after the `ls-*` classes (the exceptions are
`WithShortcut` and `ShortcutTooltip`, see their sections).

### ShortcutHint

```tsx
import { ShortcutHint } from "lanzate-shortcuts/react";

<ShortcutHint keys="mod+k" />
<ShortcutHint keys="mod+shift+p" label="Command palette" content="label-and-keys" size="sm" variant="outline" />
```

| Prop        | Values                                                              | Default   |
| ----------- | ------------------------------------------------------------------- | --------- |
| `keys`      | A key string as in `useShortcut`                                    | required  |
| `label`     | Plain text shown before the keys                                    | none      |
| `content`   | `"keys"`, `"label-and-keys"` (the label shows only with this value) | `"keys"`  |
| `size`      | `"sm"`, `"md"`                                                      | `"md"`    |
| `variant`   | `"solid"`, `"outline"`                                              | `"solid"` |
| `hideBelow` | `"never"`, `"touch"`, `"sm"`, `"md"`, `"lg"`                        | `"never"` |

Keys follow the platform: `⌘K` on a Mac, `Ctrl+K` elsewhere. The root is a `<span>` (`data-slot="hint"`) with a
`ref` and any span props.

### ShortcutBadge

```tsx
import { ShortcutBadge } from "lanzate-shortcuts/react";

<ShortcutBadge keys="mod+k" />;
```

A compact square with only the main key (`K`). Its root has `role="img"` and an accessible name with the whole
combination (`Ctrl + K`, `⌘ + K` on a Mac), so a screen reader does not read only "K". Your own `aria-label` or
`aria-labelledby` wins as the name; your own `title` only replaces the hover text. Props: `keys`, `size`, `variant`, `hideBelow` (default `"never"`).

### WithShortcut

```tsx
import { WithShortcut } from "lanzate-shortcuts/react";

<WithShortcut keys="mod+k" label="Search" content="label-and-keys">
  <button type="button" onClick={() => openSearch()}>
    Search
  </button>
</WithShortcut>;
```

The element comes first and the hint follows it as a sibling, only in `inline` mode. In `bar` and `disabled` mode
(and with `visible={false}`) the output is exactly your element, with no wrapper and no attribute.

| Prop               | Values                                                                | Default           |
| ------------------ | --------------------------------------------------------------------- | ----------------- |
| `keys`             | A key string                                                          | required          |
| `children`         | The element described                                                 | required          |
| `placement`        | `"end"`, `"top-start"`, `"top-end"`, `"bottom-start"`, `"bottom-end"` | `"end"`           |
| `wrapperClassName` | Class for the wrapper (corner placements only)                        | none              |
| `appearance`       | `"hint"`, `"badge"` (only for `"end"`)                                | `"hint"`          |
| `content`, `label` | As in `ShortcutHint` (only for `"end"` with `appearance="hint"`)      | `"keys"`          |
| `size`, `variant`  | As in `ShortcutHint`                                                  | `"md"`, `"solid"` |
| `visible`          | `false` removes the hint and the injected attributes                  | `true`            |
| `ariaKeyShortcuts` | `false` skips `aria-keyshortcuts` and `aria-describedby`              | `true`            |
| `hideBelow`        | As in `ShortcutHint`                                                  | `"touch"`         |

It takes no rest props and no `ref` of its own: the `ref` of your element stays on your element.

### ShortcutTooltip

```tsx
import { ShortcutTooltip } from "lanzate-shortcuts/react";

<ShortcutTooltip label="Save draft" keys="mod+s">
  <button type="button" onClick={() => saveDraft()}>
    Save
  </button>
</ShortcutTooltip>;
```

Full details in [Tooltip](#tooltip).

### ShortcutBar

```tsx
import { ShortcutBar } from "lanzate-shortcuts/react";

<ShortcutBar label="Shortcuts" position="bottom" layout="inline" />;
```

Lists the active shortcuts that have a label, in `bar` mode. Full details in [Contextual bar](#contextual-bar).

### ShortcutModeToggle, ShortcutModeCycle and ShortcutModeSelect

```tsx
import { ShortcutModeCycle, ShortcutModeSelect, ShortcutModeToggle } from "lanzate-shortcuts/react";

<ShortcutModeToggle aria-label="Shortcut hints" />
<ShortcutModeCycle />
<ShortcutModeSelect aria-label="Shortcut hints" />
```

Full details in [Mode controls](#mode-controls).

## Mode controls

Three ways to let people pick the hint mode (`bar`, `inline` or `disabled`):

```tsx
const labels = { bar: "Bar", inline: "Inline", disabled: "Off" };

// A segmented control: one button per mode.
<ShortcutModeToggle aria-label="Shortcut hints" labels={labels} />

// One button: shows the icon of the current mode and moves to the next one on click.
<ShortcutModeCycle labels={{ bar: "Hints: bar", inline: "Hints: inline", disabled: "Hints: off" }} />

// A native select. Option labels are plain strings.
<ShortcutModeSelect aria-label="Shortcut hints" labels={labels} />
```

| Prop       | Applies to       | Notes                                                                                                                                                     |
| ---------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`    | all three        | Controlled mode. Without it, the control reads and writes the stored hint mode (`useHintMode`)                                                            |
| `onChange` | all three        | Called with the new mode (not the event), controlled or not. The cycle button calls it with the next mode                                                 |
| `modes`    | all three        | Which modes to offer, in order. Default `HINT_MODES` (`bar`, `inline`, `disabled`). Invalid and duplicated ids are dropped; an empty list renders nothing |
| `labels`   | all three        | Text per mode. A missing entry falls back to the mode id. Toggle and cycle take React nodes; select takes strings (an `<option>` cannot hold elements)    |
| `icons`    | cycle only       | Replaces the drawn icon of the listed modes, for example `icons={{ bar: <MyIcon /> }}`                                                                    |
| `size`     | toggle and cycle | `"sm"` or `"md"` (default). The select has no `size`                                                                                                      |

All three:

- **Always render, in `disabled` too**: they are what brings the hints back. All three stay in sync through the
  same stored mode, and `onChange` runs in both controlled and uncontrolled use.
- Have no built-in text. The toggle and select need a name from you (`aria-label`, `aria-labelledby` or, for the
  select, an associated `<label>`).
- Forward their extra props and `ref` to the root: a `div` (`role="group"`) for the toggle, a `button` for the cycle
  and a `select` for the select.

The cycle button is named by what it is now: its accessible name is `labels[mode]` (or the mode id), in a visually
hidden live region, so a screen reader announces the new name after each click. Pass your own `aria-label` to
override it. The icon itself is `aria-hidden`.

### Build your own control

`useModeControl`, the hook behind the three controls, is private. To make your own, use the public `useHintMode` and
`HINT_MODES`:

```tsx
import { HINT_MODES } from "lanzate-shortcuts";
import { useHintMode } from "lanzate-shortcuts/react";

function MyModePicker() {
  const [mode, setMode] = useHintMode();
  return (
    <div role="group" aria-label="Shortcut hints">
      {HINT_MODES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === mode}
          onClick={() => setMode(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
```

A popover menu for the mode is planned for 0.2.

## Placement for `WithShortcut`

- **`placement="end"` (default)**: the hint is a sibling that follows your element in flow. There is no wrapper, so
  in `bar` and `disabled` mode nothing of the library is left in the DOM.
- **A corner** (`"top-start"`, `"top-end"`, `"bottom-start"`, `"bottom-end"`): a single-key badge overlays that
  corner of your element (logical, so `start` and `end` flip in right-to-left). `appearance` and `content` are
  ignored. A corner needs a positioned box, so your element and the badge are wrapped in one
  `<span data-slot="with-shortcut" class="ls-with-shortcut">`.

```tsx
<WithShortcut keys="mod+k" placement="bottom-end" wrapperClassName="my-icon-button">
  <button type="button" aria-label="Search">
    <SearchIcon />
  </button>
</WithShortcut>
```

Things to know about corners:

- **The wrapper stays in every mode** (`bar`, `inline`, `disabled`, and with `visible={false}`). It is inert there
  (no hint, no ARIA, no id, zero-specificity styles), but it is a trace: "no trace in `disabled`" holds only for
  `placement="end"`. Keeping the wrapper is what keeps your element's DOM node, state and focus when the mode
  changes.
- `wrapperClassName` goes on that wrapper (it is `display: inline-block` and `position: relative`). Its layout is
  your business.
- The badge overhangs the corner by `--ls-hint-corner-offset` (`-4px`), so an ancestor with `overflow: hidden`
  clips it. There is no collision handling.
- Keep `placement` static per call site. Switching between `end` and a corner changes the tree and remounts your
  element once.

## Tooltip

`ShortcutTooltip` is a hover and keyboard-focus tooltip for one element, with a title and, when you give `keys`, the
shortcut next to it.

| Prop        | Values                                                                         | Default  |
| ----------- | ------------------------------------------------------------------------------ | -------- |
| `label`     | Title text (plain text from your app)                                          | required |
| `keys`      | Key string. Absent or `""`: the label only, no hint and no `aria-keyshortcuts` | none     |
| `children`  | One React element that forwards its props to its root                          | required |
| `placement` | `"top"`, `"bottom"`                                                            | `"top"`  |
| `delay`     | Milliseconds before it opens on pointer hover. Closing is immediate            | `0`      |
| `size`      | `"sm"`, `"md"` (also the size of the inner hint)                               | `"md"`   |
| `className` | Class for the wrapper span                                                     | none     |

```tsx
<ShortcutTooltip label="Settings">
  <button type="button" aria-label="Settings">
    <GearIcon />
  </button>
</ShortcutTooltip>
```

Behavior:

- **It shows in every hint mode** (`bar`, `inline` and `disabled`). It never reads the mode: if your app does not want
  it, do not render it.
- It wraps your element in a positioned `<span data-slot="tooltip">`, so it takes no rest props and no `ref` (only
  `className`).
- Pointer hover opens it after `delay` ms (instant by default). Keyboard focus (`:focus-visible`) opens it at once.
  It stays open while the pointer is over the bubble. Leaving or blurring closes it. **Escape** closes it until the
  next hover or focus.
- Touch pointers are ignored: **on touch it shows on focus only**, and `hideBelow` does not apply.
- The bubble is a `role="tooltip"` element and your element gets `aria-describedby`; with `keys` it also gets
  `aria-keyshortcuts`. Existing `aria-describedby` values are kept. The bubble has the `hidden` attribute while
  closed.
- A coral bubble with an arrow (a 10px square rotated 45 degrees, in the same color), 4px radius and white text.
  Enter and exit are animated. With `prefers-reduced-motion: reduce` only a fade remains.
- It is **CSS only**: the placement is `top` or `bottom`, with **no collision handling and no portal**. Near a
  viewport edge it can overflow, and inside an ancestor with `overflow: hidden` it can be clipped. Leave room, or
  use another placement.
- **If your app already has a full tooltip**, keep it and put a standalone `ShortcutHint` inside its content. A
  standalone hint works in every mode.

Look and motion are the 26 `--ls-tooltip-*` variables of [CSS variables](#css-variables). To turn the animation off,
set the durations to `0ms` and the travel to `0px`:

```css
:root {
  --ls-tooltip-enter-duration: 0ms;
  --ls-tooltip-exit-duration: 0ms;
  --ls-tooltip-fade-in-duration: 0ms;
  --ls-tooltip-fade-out-duration: 0ms;
  --ls-tooltip-travel: 0px;
}
```

## Contextual bar

`ShortcutBar` lists the active shortcuts that have a `label` (entries without a label are skipped), newest scope
first. It renders only in `bar` mode, and renders nothing when there is nothing to list. The heading comes from the
`label` prop (omit it: no heading) and each entry's text from `registry.getLabel`, so `resolveLabel` applies.

| Prop        | Values                                                   | Default               |
| ----------- | -------------------------------------------------------- | --------------------- |
| `label`     | Heading (any React node)                                 | none                  |
| `scopes`    | Only entries from these scopes                           | every active shortcut |
| `position`  | `"bottom"`, `"bottom-start"`, `"bottom-end"`, `"static"` | `"bottom"`            |
| `layout`    | `"inline"`, `"stacked"`                                  | `"inline"`            |
| `tone`      | `"subtle"`, `"normal"`                                   | `"subtle"`            |
| `size`      | `"sm"`, `"md"`                                           | `"md"`                |
| `hideBelow` | `"never"`, `"touch"`, `"sm"`, `"md"`, `"lg"`             | `"touch"`             |

Its root is a `div` with `role="group"` and your extra props. Use `aria-label` or `aria-labelledby` to name it
(the `label` heading names it by default).

**Position.** `bottom` is fixed at the bottom center, `bottom-start` and `bottom-end` are fixed at the bottom corners
(logical: they flip in right-to-left), `static` applies no positioning at all (normal flow, you place it). The
placement is plain zero-specificity CSS keyed by `data-position`, so a class of yours replaces it without
`!important`:

```css
.my-bar {
  inset-block: 1rem auto; /* move it to the top */
}
```

Or use `position="static"` and your own layout. The distance and the layer are `--ls-bar-offset` and `--ls-bar-z`.

**Layout.** `inline` puts label and keys on one row. `stacked` puts the key cap above its label. The stacked bar
wraps at narrow widths, and the separator dot can end up at the start of a row. The stacked key caps have their own
size (`--ls-bar-key-height`), so `size="sm"` does not change them.

**Tone.** The default, `tone="subtle"`, is the dimmed brand look (the heading, and in the `stacked` layout the key caps
and the labels, are drawn with reduced alpha). It is a **documented exception to the 4.5:1 text contrast rule**, and the ratios against the page are:

| Part               | Light  | Dark   |
| ------------------ | ------ | ------ |
| Heading            | 2.22:1 | 3.28:1 |
| Key caps (stacked) | 1.91:1 | 2.63:1 |
| Stacked labels     | 1.56:1 | 1.88:1 |

`tone="normal"` draws all of them in the full muted color with no dimming, which meets 4.5:1 (4.60:1 in light, 7.19:1 in
dark). Use it when contrast matters more than the dimmed look. Any single `--ls-bar-*` variable can still be
overridden.

`hideBelow` defaults to `"touch"`: the bar hides on devices with a coarse pointer and no hover (see
[touch devices](#touch-devices)).

## Accessibility

- Key caps are semantic `<kbd>` elements. The key separator is `aria-hidden`.
- `WithShortcut` and `ShortcutTooltip` put `aria-keyshortcuts` on your element (`Control+K` on Windows and Linux,
  `Meta+K` on a Mac) and `aria-describedby` pointing at the hint or the bubble. An existing `aria-describedby`
  value is kept and the id is appended; an existing `aria-keyshortcuts` is never overwritten. The shortcut is never
  part of the accessible name, only of the description.
- **Custom components must forward props** to get those attributes. The component receives them as props, so it has
  to pass unknown props (`...rest`) to its root element. A custom component that drops them only keeps the visible
  hint. A plain `<button>` or `<a>` always works.
- A focused `<select>` counts as an input, so a shortcut registered without `enableInInputs` does not fire while a
  `ShortcutModeSelect` has focus (see "Typing and focus" in the Core API).
- Hover-only effects use `@media (hover: hover)`, and the styles adapt to forced colors, `prefers-contrast: more` and
  `prefers-reduced-motion`.

## Theming

Headless first: every component sets `data-slot` and `ls-*` classes, and the default look is a set of `--ls-*`
variables. Override a variable anywhere in the cascade, or write your own rules against `data-slot`.

### CSS variables

`theme.css` is **generated** from `tokens/tokens.json` (Style Dictionary), so do not edit it by hand. These are the
111 variables, grouped by component, with the light default and the dark value. Dark values apply with the signals
of [dark mode](#dark-mode); "same" means the variable does not change.

#### Base and color

| Variable             | Light (default)                                              | Dark                         |
| -------------------- | ------------------------------------------------------------ | ---------------------------- |
| `--ls-font-mono`     | `ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace` | same                         |
| `--ls-font-sans`     | `system-ui, sans-serif`                                      | same                         |
| `--ls-font-size-sm`  | `0.625rem`                                                   | same                         |
| `--ls-font-size-md`  | `0.6875rem`                                                  | same                         |
| `--ls-radius`        | `0.25rem`                                                    | same                         |
| `--ls-radius-sm`     | `0.125rem`                                                   | same                         |
| `--ls-color-surface` | `oklch(1 0 0)`                                               | `oklch(0.20 0.006 56.043)`   |
| `--ls-color-text`    | `oklch(0.15 0.004 49.25)`                                    | `oklch(0.985 0.001 106.423)` |
| `--ls-color-muted`   | `oklch(0.54 0.013 58.071)`                                   | `oklch(0.70 0.01 56.259)`    |
| `--ls-color-border`  | `oklch(0.90 0.01 80)`                                        | `oklch(1 0 0 / 10%)`         |
| `--ls-color-accent`  | `oklch(0.68 0.18 35)`                                        | `oklch(0.70 0.18 35)`        |
| `--ls-color-focus`   | `oklch(0.68 0.18 35)`                                        | `oklch(0.70 0.18 35)`        |
| `--ls-color-danger`  | `oklch(0.577 0.245 27.325)`                                  | `oklch(0.704 0.191 22.216)`  |

#### Key caps (ShortcutHint, ShortcutBadge)

| Variable                  | Light (default)                  | Dark                            |
| ------------------------- | -------------------------------- | ------------------------------- |
| `--ls-key-bg`             | `oklch(0.96 0.01 80)`            | `oklch(0.25 0.007 34.298)`      |
| `--ls-key-fg`             | `oklch(0.15 0.004 49.25)`        | `oklch(0.985 0.001 106.423)`    |
| `--ls-key-border`         | `oklch(0.90 0.01 80 / 50%)`      | `oklch(1 0 0 / 5%)`             |
| `--ls-key-outline-border` | `oklch(0.90 0.01 80 / 70%)`      | `oklch(1 0 0 / 7%)`             |
| `--ls-key-outline-bg`     | `transparent`                    | same                            |
| `--ls-key-sep-color`      | `oklch(0.55 0.013 58.071 / 50%)` | `oklch(0.70 0.01 56.259 / 50%)` |
| `--ls-key-radius`         | `0.25rem`                        | same                            |
| `--ls-key-gap`            | `0.125rem`                       | same                            |
| `--ls-key-height-sm`      | `1.25rem`                        | same                            |
| `--ls-key-height-md`      | `1.5rem`                         | same                            |
| `--ls-key-padding-x-sm`   | `0.375rem`                       | same                            |
| `--ls-key-padding-x-md`   | `0.5rem`                         | same                            |
| `--ls-key-font-size-sm`   | `0.6875rem`                      | same                            |
| `--ls-key-font-size-md`   | `0.75rem`                        | same                            |

#### Hint and badge

| Variable                  | Light (default)                                                   | Dark                            |
| ------------------------- | ----------------------------------------------------------------- | ------------------------------- |
| `--ls-hint-gap`           | `0.375rem`                                                        | same                            |
| `--ls-hint-offset`        | `0.5rem`                                                          | same                            |
| `--ls-hint-corner-offset` | `-0.25rem`                                                        | same                            |
| `--ls-badge-size`         | `1rem`                                                            | same                            |
| `--ls-badge-radius`       | `0.375rem`                                                        | same                            |
| `--ls-badge-shadow`       | `0 1px 3px oklch(0 0 0 / 10%), 0 1px 2px -1px oklch(0 0 0 / 10%)` | same                            |
| `--ls-badge-bg`           | `oklch(95.162% 0.0244 83.39 / 90%)`                               | `oklch(0.15 0.004 49.25 / 90%)` |
| `--ls-badge-border`       | `oklch(0.90 0.01 80 / 60%)`                                       | `oklch(1 0 0 / 6%)`             |

#### ShortcutBar

| Variable                               | Light (default)                                                        | Dark                            |
| -------------------------------------- | ---------------------------------------------------------------------- | ------------------------------- |
| `--ls-bar-bg`                          | `oklch(95.162% 0.0244 83.39 / 70%)`                                    | `oklch(0.15 0.004 49.25 / 70%)` |
| `--ls-bar-fg`                          | `oklch(0.15 0.004 49.25)`                                              | `oklch(0.985 0.001 106.423)`    |
| `--ls-bar-border`                      | `oklch(0.90 0.01 80)`                                                  | `oklch(1 0 0 / 10%)`            |
| `--ls-bar-frame-border`                | `oklch(0.90 0.01 80 / 40%)`                                            | `oklch(1 0 0 / 4%)`             |
| `--ls-bar-label-fg`                    | `oklch(0.55 0.013 58.071 / 60%)`                                       | `oklch(0.70 0.01 56.259 / 60%)` |
| `--ls-bar-separator-color`             | `oklch(0.90 0.01 80 / 60%)`                                            | `oklch(1 0 0 / 6%)`             |
| `--ls-bar-inline-separator-color`      | `oklch(0.90 0.01 80 / 35%)`                                            | `oklch(1 0 0 / 3.5%)`           |
| `--ls-bar-key-fg`                      | `oklch(0.55 0.013 58.071 / 50%)`                                       | `oklch(0.70 0.01 56.259 / 50%)` |
| `--ls-bar-key-border`                  | `oklch(0.90 0.01 80 / 30%)`                                            | `oklch(1 0 0 / 3%)`             |
| `--ls-bar-key-sep-color`               | `oklch(0.55 0.013 58.071 / 30%)`                                       | `oklch(0.70 0.01 56.259 / 30%)` |
| `--ls-bar-blur`                        | `blur(12px)`                                                           | same                            |
| `--ls-bar-shadow`                      | `0 4px 6px -1px oklch(0 0 0 / 10%), 0 2px 4px -2px oklch(0 0 0 / 10%)` | same                            |
| `--ls-bar-separator`                   | `"\00b7"`                                                              | same                            |
| `--ls-bar-padding`                     | `0.5rem 1rem`                                                          | same                            |
| `--ls-bar-radius`                      | `9999px`                                                               | same                            |
| `--ls-bar-offset`                      | `1rem`                                                                 | same                            |
| `--ls-bar-label-gap`                   | `0.75rem`                                                              | same                            |
| `--ls-bar-separator-gap`               | `0.625rem`                                                             | same                            |
| `--ls-bar-entry-font-size`             | `0.75rem`                                                              | same                            |
| `--ls-bar-stack-item-gap`              | `1.1875rem`                                                            | same                            |
| `--ls-bar-stack-label-font-size`       | `0.5625rem`                                                            | same                            |
| `--ls-bar-stack-label-max-inline-size` | `5rem`                                                                 | same                            |
| `--ls-bar-key-height`                  | `1rem`                                                                 | same                            |
| `--ls-bar-key-padding-x`               | `0.25rem`                                                              | same                            |
| `--ls-bar-label-letter-spacing`        | `0.025em`                                                              | same                            |
| `--ls-bar-stack-gap`                   | `0.125rem`                                                             | same                            |
| `--ls-bar-label-opacity`               | `0.35`                                                                 | same                            |
| `--ls-bar-z`                           | `50`                                                                   | same                            |

#### Mode controls (toggle, and the shared look of cycle and select)

| Variable                          | Light (default)       | Dark                       |
| --------------------------------- | --------------------- | -------------------------- |
| `--ls-toggle-bg`                  | `oklch(0.96 0.01 80)` | `oklch(0.25 0.007 34.298)` |
| `--ls-toggle-active-bg`           | `oklch(0.68 0.18 35)` | `oklch(0.70 0.18 35)`      |
| `--ls-toggle-active-fg`           | `oklch(1 0 0)`        | same                       |
| `--ls-toggle-radius`              | `0`                   | same                       |
| `--ls-toggle-option-radius`       | `0`                   | same                       |
| `--ls-toggle-gap`                 | `0.25rem`             | same                       |
| `--ls-toggle-padding`             | `0.25rem`             | same                       |
| `--ls-toggle-border-width`        | `1px`                 | same                       |
| `--ls-toggle-mark-size`           | `0.375rem`            | same                       |
| `--ls-toggle-option-padding-x`    | `0.625rem`            | same                       |
| `--ls-toggle-option-padding-y`    | `0.375rem`            | same                       |
| `--ls-toggle-option-padding-x-sm` | `0.5rem`              | same                       |
| `--ls-toggle-option-padding-y-sm` | `0.25rem`             | same                       |
| `--ls-toggle-option-gap`          | `0.375rem`            | same                       |
| `--ls-toggle-touch-size`          | `2.75rem`             | same                       |
| `--ls-toggle-letter-spacing`      | `0.05em`              | same                       |

#### ShortcutModeCycle and icons

| Variable                 | Light (default)             | Dark                        |
| ------------------------ | --------------------------- | --------------------------- |
| `--ls-cycle-size`        | `2rem`                      | same                        |
| `--ls-cycle-radius`      | `0.25rem`                   | same                        |
| `--ls-cycle-disabled-fg` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` |
| `--ls-icon-size-sm`      | `0.875rem`                  | same                        |
| `--ls-icon-size-md`      | `1rem`                      | same                        |
| `--ls-icon-stroke`       | `2px`                       | same                        |

#### ShortcutTooltip

| Variable                           | Light (default)                  | Dark                  |
| ---------------------------------- | -------------------------------- | --------------------- |
| `--ls-tooltip-bg`                  | `oklch(0.68 0.18 35)`            | `oklch(0.70 0.18 35)` |
| `--ls-tooltip-fg`                  | `oklch(1 0 0)`                   | same                  |
| `--ls-tooltip-radius`              | `0.25rem`                        | same                  |
| `--ls-tooltip-padding-x`           | `0.75rem`                        | same                  |
| `--ls-tooltip-padding-y`           | `0.375rem`                       | same                  |
| `--ls-tooltip-font-size`           | `0.75rem`                        | same                  |
| `--ls-tooltip-max-inline-size`     | `20rem`                          | same                  |
| `--ls-tooltip-offset`              | `10px`                           | same                  |
| `--ls-tooltip-arrow-size`          | `10px`                           | same                  |
| `--ls-tooltip-arrow-inset`         | `2px`                            | same                  |
| `--ls-tooltip-arrow-radius`        | `2px`                            | same                  |
| `--ls-tooltip-z`                   | `150`                            | same                  |
| `--ls-tooltip-gap`                 | `0.5rem`                         | same                  |
| `--ls-tooltip-key-border`          | `oklch(1 0 0 / 60%)`             | same                  |
| `--ls-tooltip-travel`              | `0.375rem`                       | same                  |
| `--ls-tooltip-enter-duration`      | `340ms`                          | same                  |
| `--ls-tooltip-enter-easing`        | `cubic-bezier(0.2, 0.9, 0.3, 1)` | same                  |
| `--ls-tooltip-enter-scale-from`    | `0.92`                           | same                  |
| `--ls-tooltip-enter-scale-peak`    | `1.03`                           | same                  |
| `--ls-tooltip-enter-rotate-peak`   | `-3deg`                          | same                  |
| `--ls-tooltip-enter-rotate-settle` | `2deg`                           | same                  |
| `--ls-tooltip-enter-overshoot`     | `0.2`                            | same                  |
| `--ls-tooltip-exit-duration`       | `130ms`                          | same                  |
| `--ls-tooltip-exit-scale`          | `0.95`                           | same                  |
| `--ls-tooltip-fade-in-duration`    | `120ms`                          | same                  |
| `--ls-tooltip-fade-out-duration`   | `100ms`                          | same                  |

The `--ls-toggle-*` look (tray and options) is shared by the cycle button and the select. `--ls-toggle-radius` and
`--ls-toggle-option-radius` are bare `0`, which is valid only in `border-radius`, so do not use them inside
`calc()`. `--ls-tooltip-offset` needs a unit (`0px`, not `0`).

### Dark mode

Light is the default. Dark is explicit, so nothing changes with the operating system unless you ask. With no signal
the page is light, whatever the OS prefers. Three signals turn it on:

| Signal                                                          | Effect                                                                          |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `class="dark"` on any element                                   | Dark for that element and everything below (the Tailwind and shadcn convention) |
| `data-ls-color-scheme="dark"` on any element                    | The same, explicit                                                              |
| `data-ls-color-scheme="auto"` on any element (usually `<html>`) | Follows `prefers-color-scheme`                                                  |

`data-ls-color-scheme="light"` puts light values back, so a light section can sit inside a dark one. All of them nest.
On the same element the precedence is: an explicit `data-ls-color-scheme` of `light` or `dark`, then `.dark`, then
`auto`. On different elements the closest one wins, as with any inherited custom property. Each block also sets
`color-scheme`.

```html
<html data-ls-color-scheme="auto"></html>
```

### Brand contrast exception

White text on the coral accent (the tooltip and the selected option of the toggle) is a documented brand exception
to the 4.5:1 rule: **3.11:1 in light and 2.88:1 in dark**. The pairs are the variables `--ls-tooltip-fg` /
`--ls-tooltip-bg` and `--ls-toggle-active-fg` / `--ls-toggle-active-bg`, so you can change either side. The bar's
dimmed `tone="subtle"` is the other exception (see [Contextual bar](#contextual-bar)). Every other text pair is
tested at 4.5:1 or more.

### Icons

The three icons of the cycle button (a keyboard for `bar`, an eye for `inline` and a struck-through keyboard for
`disabled`) are small inline SVGs drawn for this library. They are `aria-hidden`; their size and stroke are
`--ls-icon-size-sm`, `--ls-icon-size-md` and `--ls-icon-stroke`. Replace any of them with the `icons` prop.

## Behavior notes

### Touch devices

`hideBelow="touch"` is not a width: it matches `(hover: none) and (pointer: coarse)`, a device with a coarse pointer
and no hover, such as a phone or a tablet. `"sm"`, `"md"` and `"lg"` hide below 640, 768 and 1024 px. It is pure CSS
(the element is in the DOM, with `display: none`), so there is no hydration difference.

**Known limit:** a tablet with a Bluetooth keyboard and no mouse may still report a coarse pointer, and the hints
stay hidden. Set `hideBelow="never"` on `WithShortcut` and `ShortcutBar` to show them. Detecting the first physical
keydown to reveal them automatically is planned for 0.2.

### Text and i18n

The library has no built-in text and no built-in language. Text comes in through props:

- the bar `label` (the heading);
- `labels` on the toggle, the cycle button and the select (when a mode has no entry, the mode id is shown);
- `label` on `ShortcutTooltip`, `ShortcutHint` and `WithShortcut`;
- the entry labels the bar lists, from the `label` option of `useShortcut`, read through `registry.getLabel`, which
  applies the optional `resolveLabel` of your registry:

```tsx
const registry = createShortcutRegistry({ resolveLabel: (label) => translate(label) });
```

### Layout shift

The hint modes are SSR and hydration safe: the first render always uses the default mode (`bar`), and a stored mode is
read after mount. So for a user whose stored mode is `inline`, `WithShortcut` hints appear after hydration and move
the neighbours of your element. To avoid it, set the default mode of your registry to the one most people use, so the
first render already matches (the stored choice still replaces it after mount). Pass that registry to
`ShortcutProvider`:

```tsx
const registry = createShortcutRegistry({ hintMode: { defaultMode: "inline" } });
```

### Block children

`WithShortcut` with `placement="end"` puts the hint after your element as a sibling. A block-level element (a
full-width button) pushes the hint to the next line. Wrap the pair in your own flex row to keep them side by side:

```tsx
<div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
  <WithShortcut keys="mod+k">
    <button type="button" style={{ flex: 1 }}>
      Search
    </button>
  </WithShortcut>
</div>
```

## Known limits

- **A fixed bar is not portaled.** An ancestor with `transform`, `filter` or `perspective` becomes the containing
  block of `position: fixed`, so the bar anchors to that ancestor instead of the viewport. Render the bar outside
  such an ancestor, or use `position="static"`.
- **The tooltip has no collision handling and no portal.** It can overflow near a viewport edge and be clipped by an
  ancestor with `overflow: hidden`. Corner badges of `WithShortcut` can be clipped the same way.
- A tablet with a Bluetooth keyboard and no mouse may stay hidden under `hideBelow="touch"` (see
  [touch devices](#touch-devices)).
- Key sequences (`"g i"`) are not supported yet.

## Deferred

Not in 0.1.0. Most are additive candidates for 0.2:

- A help dialog.
- SCSS, Tailwind v4 `@theme` and TypeScript token outputs, and the `minimal` and `shadcn` themes.
- A full tooltip engine: collision handling, flip, portal, a controlled `open` prop, rich content and a mode-aware option.
- Detecting the first physical keydown to reveal hints on touch-first devices.
- A popover menu to choose the mode (0.2), a public `useModeControl`, and a `size` for `ShortcutModeSelect`.
- A `platform` prop on the components.
- Bar `max`, `filter` and `includeUnlabeled`, and `position="top"`.
- More `placement` values (`top`, `start`), corners anchored with no wrapper, and a wrapper with rest props.
- Arrow-key navigation (roving tabindex) in the bar and the toggle.
- The demo site and GIFs (phase 4), and Vue or Svelte adapters.

## Bundle sizes

Measured on a production build of this branch (bytes, `gzip -9`). `dist/core/index.js` is the same size as before the
visual components; the React entry grew by the eight components, and the two stylesheets are new files you import
only if you want the default look.

| File                  | Raw   | Gzip  | Before (raw / gzip) |
| --------------------- | ----- | ----- | ------------------- |
| `dist/core/index.js`  | 30169 | 8100  | 30169 / 8100        |
| `dist/react/index.js` | 54532 | 13591 | 32160 / 8624        |
| `dist/theme.css`      | 9839  | 1565  | new                 |
| `dist/styles.css`     | 25196 | 5248  | new                 |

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
- `label` is optional plain text. The bar and the hint components read it from the registry (and so will the help
  dialog later); text never has a built-in language. `resolveLabel` can translate it (see below).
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

- Hooks and provider: `ShortcutProvider`, `useShortcutRegistry`, `useShortcut`, `useShortcutScope`, `useShortcuts`,
  `useHintMode`, `usePlatform`.
- Components: `ShortcutHint`, `ShortcutBadge`, `WithShortcut`, `ShortcutTooltip`, `ShortcutBar`, `ShortcutModeToggle`,
  `ShortcutModeCycle`, `ShortcutModeSelect`.
- Types: `ShortcutProviderProps`, `UseShortcutScopeOptions`, `UseShortcutsOptions`, `UseHintModeResult`,
  `ShortcutHintProps`, `ShortcutBadgeProps`, `WithShortcutProps`, `ShortcutTooltipProps`, `ShortcutBarProps`,
  `ShortcutModeToggleProps`, `ShortcutModeCycleProps`, `ShortcutModeSelectProps`, `HintContent`, `HintSize`,
  `HintVariant`, `HintHideBelow`, `WithShortcutPlacement`, `ShortcutTooltipPlacement`, `ShortcutBarPosition`,
  `ShortcutBarLayout`, `ShortcutBarTone`, `ShortcutModeIcons`.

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
