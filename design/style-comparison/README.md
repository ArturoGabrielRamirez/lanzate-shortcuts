# Style comparison page

A static page to compare four looks of the hint, badge, bar and mode toggle, in light and dark, and to pick one.
It is a design aid. It is **not shipped**: `design/` is not in `package.json` `files`, and it is ignored by eslint and
prettier.

## How to open it

Double-click `index.html` (or open it from your browser's File menu). No server, no build, no network, no dependency.

The buttons at the top:

- **Color scheme signal**: `no signal` (variants B, C and D are light, even if the OS is dark; A is dark), `attribute light`, `attribute dark`
  (`data-ls-color-scheme="dark"`), `.dark class` and `attribute auto` (`data-ls-color-scheme="auto"`, follows the OS). These are
  the three signals of spec 3.3 plus the explicit light.
- **Width**: 360, 768, 1280. The frame narrows and the `hideBelow` examples hide as they would. `touch` is simulated as a phone or tablet
  at 360 and 768 (hidden) and a desktop at 1280 (shown); `sm`, `md` and `lg` hide under 640, 768 and 1024.
- **Platform**: Windows / Linux (`Ctrl + K`) or Mac (`⌘K`, no separator).

Variant A starts with three mock app headers (bar, inline corner badges, disabled), then the sections below. The corner badge uses a
demo-only positioned wrapper (`demo-anchor`) because corner placements are deferred in the library (spec 3.3); the header, logo, nav and
icon squares are demo-only classes (`demo-*`) in `a-industrial.css`. Under no color signal A is dark, so use "attribute light" to see its
light look.

Each variant section shows: key caps (`sm` and `md`, solid and outline, one, two and three keys), a hint with a label, a badge, a button
with the inline hint after it, the bar (static, inside a mock page area), the toggle with its three states, the `hideBelow` options and the
contrast table.

## The variants

| Variant | File | In short |
|---|---|---|
| A | `variants/a-industrial.css` | The reference app look (measured in the running app), dark first: 4px radius on nav links, buttons and icon buttons, 2px on key caps, square segmented toggle (6px mark on the selected option) with a coral active option, 1px borders, small uppercase mono, faint boxed key caps (20px and 24px), flat bar inline in a header (card at 95% with a slight blur, bottom border only) with the key cap over a tiny dimmed label, floating pill bar, 16px corner chips with a 6px radius and a small shadow, and three mode controls (group, cycle button, select) |
| B | `variants/b-industrial-sober.css` | Calmer industrial: neutral warm grey, muted brick accent, radius 0.375rem, keyboard-cap bottom edge, uppercase bar label |
| C | `variants/c-minimal.css` | Black and white, no accent color, flat grey key caps with no border, smaller sizes, no bar blur or shadow, `/` between bar entries |
| D | `variants/d-shadcn-like.css` | Zinc neutrals, thin key border plus a one-pixel shadow, radius 0.5rem, near-black accent, soft floating bar |

Every variant file defines the final candidate variable names (`--ls-*`, spec 3.3) scoped to `[data-variant="x"]`, with the dark values under
`.dark`, `[data-ls-color-scheme="dark"]` and (inside the media query) `[data-ls-color-scheme="auto"]`, and the rules for the final class
names (`ls-hint`, `ls-key`, `ls-badge`, `ls-bar`, `ls-toggle`, ...). The winner is promoted, not redrawn: its values go to
`tokens/tokens.json` and its rules to `src/styles/*.css` (selectors wrapped in `:where()`, variant prefix dropped).

## Where the values come from

The look reference in `agent-os/specs/2026-12-06-visual-components/planning/requirements.md` (design values only: cream surface about
`oklch(95% 0.024 83)`, coral accent about `oklch(0.68 0.18 35)`, radius 0.625rem, key cap 11px and 12px mono semibold, 20px and 24px tall,
6px padding, bar as a translucent pill with blur, 1px border, soft shadow, muted uppercase label with a divider, middle dot between entries,
16px badge). Variant A was reworked from screenshots of the owner's app instead (design values only, see the header of `a-industrial.css`). B, C and D are new values chosen for this page. The markup and class names are written from scratch with the
`ls-*` naming and the demo text is invented ("Search", "New item", "Save", "Next"). Nothing is copied from any other code base.

Colors are in `oklch()`, written in the CSS exactly as they would be in `tokens.json`. Fonts are a system monospace stack (no font files).

## Contrast ratios

Computed with a one-off script (WCAG 2.x relative luminance from the `oklch` values; the script is not committed). The translucent bar
background is composited over the surface first (the worst case: a busy backdrop under the blur cannot be measured). The same tables are
printed on the page under each variant. Minimums: 4.5:1 for text, 3:1 for non-text (focus ring, accent, borders).

"decorative" means a border below 3:1: the key text and the bar text carry the meaning, so the border only adds shape. "FAIL" is below the
minimum for something that carries meaning.


### A. Industrial (reference app look)

Colors are the brand tokens of the owner's app, so swapping the app to this library does not change its look (see "Brand mapping" below).

| Pair | Minimum | Light | Dark |
|---|---|---|---|
| Key text on key cap | 4.5:1 | 17.51 (pass) | 15.36 (pass) |
| Key text on surface (outline) | 4.5:1 | 19.68 (pass) | 17.36 (pass) |
| Bar text on bar | 4.5:1 | 19.68 (pass) | 17.36 (pass) |
| Muted text on bar | 4.5:1 | 4.87 (pass) | 6.77 (pass) |
| Active toggle text on active toggle | 4.5:1 | 3.11 (**FAIL**) | 2.88 (**FAIL**) |
| Focus ring on surface | 3:1 | 3.11 (pass) | 6.30 (pass) |
| Accent on surface | 3:1 | 3.11 (pass) | 6.30 (pass) |
| Key border on surface | 3:1 | 1.15 (decorative) | 1.86 (decorative) |
| Bar border on surface | 3:1 | 1.35 (decorative) | 2.71 (decorative) |

Rounds 5 and 6 changed no color token that the table measures, so the figures above are unchanged. One new pair, not in the table: the tiny bar entry labels and the
"Hints off" note are muted text at 35% opacity (`--ls-bar-label-opacity`), about 1.9:1 in dark and 1.6:1 in light over the surface
(blended in sRGB, as browsers do). That is **FAIL** against 4.5:1; it matches the app, and the variable lets a user raise it.

White text on the brand coral does **not** reach 4.5:1 (3.11:1 in light, 2.88:1 in dark). It matches the app, so it is the default, and
`--ls-toggle-active-fg` stays a variable so any user can override it with a darker color. The pairs that still pass are: key text, bar
text and muted text (all at 4.5:1 or more, both schemes), and the accent and focus ring (3:1, both schemes; the light value, 3.11:1,
is close to the limit). Translucent borders are measured over the surface.

#### Brand mapping (variant A)

By token name of the app. Dark uses the dark values of the same tokens.

| `--ls-*` variable | App token | Note |
|---|---|---|
| `--ls-color-surface` | `card` | Header and badge fill |
| `--ls-color-text` | `foreground` | |
| `--ls-color-muted` | `muted-foreground` | |
| `--ls-color-border` | `border` | Dark is white at 10% |
| `--ls-color-accent` | `primary` (`brand`) | Light 0.68, dark 0.70 |
| `--ls-color-focus` | `ring` | Same as `primary` |
| `--ls-key-bg` | `muted` | |
| `--ls-key-fg` | `foreground` | |
| `--ls-key-border` | `border` at 50% | As the app draws key caps |
| `--ls-key-sep-color` | `muted-foreground` | The app dims it more; not copied |
| `--ls-bar-fg` | `foreground` | |
| `--ls-bar-border` | `border` | |
| `--ls-toggle-bg` | `muted` | |
| `--ls-toggle-active-bg` | `primary` | |
| `--ls-toggle-active-fg` | `primary-foreground` | White in both schemes |
| `--demo-page` | `background` | Page only, not part of the theme |

The bar background stays transparent in A (inline in a header); the floating pill of the app (`background` at 70% with blur) is
the look of the other variants. `primary-text` (a darker coral for coral text on a light surface) is not mapped: A has no
variable for it yet, which is why coral text should be avoided at small sizes.

#### Measured/read values of A (round 6)

Round 5 values came from computed styles in the owner's running app (dark mode, 111% zoom, px divided by 1.11). Round 6 re-read the
class lists of the matching app components (design values only; Tailwind spacing 1 = 4px) and aligned A to them. Where a round 5
measurement and the class list disagree, the class list wins and the row says so.

| Part | Value |
|---|---|
| Toggle tray | inline-flex, gap 4px, padding 4px, 1px border, muted fill (`--ls-toggle-bg` = key cap fill), radius 0 |
| Toggle option | mono 10px, semibold, uppercase, line-height 1, letter spacing 0.05em, padding 6px 10px, radius 0, 1px border, gap 6px, centered |
| Toggle selected | coral fill and border, white text, **6px square mark in the current color before the label** (restored; round 5 had removed it) |
| Toggle unselected | transparent border, muted text; hover shows the border and the foreground text |
| Toggle focus | 2px ring with 1px offset |
| Key cap sm (default in the app) | mono semibold, 11px, 20px tall, padding 0 6px, 1px border at 50% (outline: 70%), muted fill (outline: transparent), foreground text, radius 4px, **no uppercase** |
| Key cap md | 12px, 24px tall, padding 0 8px, same border and fill |
| Key separator | `+`, 10px, muted at 50%, 2px each side |
| Hint label | 12px, muted, gap 6px to the key caps |
| Corner badge | min 16x16, mono 10px, bold, padding 0 4px, page color at 90%, 1px border at 60%, radius 6px, shadow-sm, pinned -4px bottom and right, no pointer events |
| Header bar key cap | 16px tall, padding 0 4px, mono 10px (normal weight), 1px border at 30%, transparent, text muted at 50%, radius 4px |
| Header bar separator | `+`, 9px, muted at 30%, 2px each side |
| Header bar entry | key group over a 9px label (muted at 35%, max 5rem, ellipsis), 2px between; entries separated by a 10px dot (border color at 35%, 8px each side) |
| Header "hints on/off" note | 10px muted at 35%, letter spacing 0.025em, 6px to one muted key cap; followed by a 16px high, 1px wide divider (border at 40%) |
| Floating bar | pill, page color at 70%, blur 12px, 1px border at 40%, shadow-md, padding 8px 16px; eyebrow label (mono 11px, medium, uppercase, 0.025em, muted at 60%) with a right divider at 40% and 12px each side; entries are outline sm hints with a 12px muted label, separated by a dot (12px, border at 60%, 10px each side) |
| Cycle button | one 32px icon button, radius 4px, 1px border, press scale 0.9; bar = coral fill (default), inline = coral outline, disabled = soft danger (10% fill, 30% border); tooltip; corner badge `A` |
| Nav link | mono 11px, weight 500, letter spacing 0.025em, uppercase, padding 0 10px, radius 4px, height 32px, gap 4px, active in coral, underline on hover |
| Header | 64px high, 16px side padding, card color at 95% with `blur(8px)`, 1px bottom border only, no radius; right group gap 8px |
| Icon button / button | 32px, radius 4px; text button: sans 14px medium, padding 0 10px |
| Select (demo) | 36px high, radius 4px, 1px border, mono 11px uppercase |

Departures from round 5: key cap radius is 4px (the class is `rounded`; round 5 had 2px from a screenshot), key caps are no longer
uppercased, and key cap sizes are now 20px and 24px (round 5 had 16px and 20px). In dark the 4% and 3.5% borders and dots (border color at
40% and 35% over white at 10%) are almost invisible; that is what the app computes, and the variables let a user raise them.

#### Variables to add in stage 2

The spec 3.3 set needs these, all defined in the four variants for the first seven rows (B, C and D set them to what they already
rendered, so they look the same). Round 6 rows (below the line) are defined in A only; B, C and D would take their current values.

| Variable | A | B, C, D |
|---|---|---|
| `--ls-badge-radius` | `0.375rem` | `var(--ls-radius-sm)` |
| `--ls-badge-shadow` | shadow-sm (`0 1px 3px` and `0 1px 2px -1px`, black at 10%) | none (D keeps its 1px key shadow) |
| `--ls-badge-bg` | page color at 90% (dark and light values) | `var(--ls-key-bg)` |
| `--ls-toggle-radius` (container) | `0` | `var(--ls-radius)` |
| `--ls-toggle-option-radius` | `0` | `var(--ls-radius-sm)` |
| `--ls-toggle-letter-spacing` | `0.05em` (was 0.5px) | `0` |
| `--ls-bar-label-opacity` | `0.35` | `1` |
| `--ls-key-radius` | `0.25rem` | `var(--ls-radius-sm)` |
| `--ls-key-font-size-sm`, `--ls-key-font-size-md` | `0.6875rem`, `0.75rem` | the existing font size variables |
| `--ls-key-padding-x-sm`, `--ls-key-padding-x-md` | `0.375rem`, `0.5rem` | `--ls-key-padding-x` |
| `--ls-key-outline-border` | border at 70% (dark: white at 7%) | the key border |
| `--ls-badge-border` | border at 60% (dark: white at 6%) | the key border |
| `--ls-hint-gap` | `0.375rem` | `0.375rem` |
| `--ls-toggle-gap` | `0.25rem` (tray padding and gap) | `0.125rem` |
| `--ls-toggle-mark-size` | `0.375rem` (6px selected mark) | none (no mark) |
| `--ls-bar-radius`, `--ls-bar-padding` | `9999px`, `0.5rem 1rem` | the current pill values |
| `--ls-bar-frame-border` | border at 40% (floating bar border and label divider) | `--ls-bar-border` |
| `--ls-bar-label-fg` | muted at 60% | `var(--ls-color-muted)` |
| `--ls-bar-separator-color`, `--ls-bar-inline-separator-color` | border at 60% (floating), at 35% (header) | `--ls-bar-border` |
| `--ls-bar-key-fg`, `--ls-bar-key-border`, `--ls-bar-key-sep-color` | muted at 50%, border at 30%, muted at 30% (header bar key caps) | the key cap values |
| `--ls-cycle-size`, `--ls-cycle-radius` | `2rem`, `0.25rem` (cycle button) | `2rem`, `var(--ls-radius)` |
| `--ls-color-danger` | `oklch(0.704 0.191 22.216)` dark, `oklch(0.577 0.245 27.325)` light (the disabled look of the cycle button) | same |

`--ls-bar-separator` is now `"·"` in A (was none); `--ls-bar-bg`, `--ls-bar-blur` and `--ls-bar-shadow` carry the floating pill values, and the
header bar overrides them to nothing with a demo-only `.demo-header .ls-bar` rule. The library needs a placement or variant distinction
(inline in a header versus floating) for that. `--ls-badge-size` is `1rem`. `--ls-badge-bg` and `--ls-bar-bg` in A are the page color,
which the theme does not know: the demo writes the value, the library would need it as a token (or `color-mix` on a page color token).
The cycle button glyphs on the page are simple demo-only SVGs drawn for this page.

### B. Sober industrial

| Pair | Minimum | Light | Dark |
|---|---|---|---|
| Key text on key cap | 4.5:1 | 14.09 (pass) | 12.63 (pass) |
| Key text on surface (outline) | 4.5:1 | 15.87 (pass) | 15.77 (pass) |
| Bar text on bar | 4.5:1 | 16.27 (pass) | 14.72 (pass) |
| Muted text on bar | 4.5:1 | 6.99 (pass) | 7.08 (pass) |
| Active toggle text on active toggle | 4.5:1 | 5.48 (pass) | 7.28 (pass) |
| Focus ring on surface | 3:1 | 5.80 (pass) | 8.12 (pass) |
| Accent on surface | 3:1 | 5.32 (pass) | 7.28 (pass) |
| Key border on surface | 3:1 | 3.62 (pass) | 3.88 (pass) |
| Bar border on surface | 3:1 | 2.45 (decorative) | 3.14 (pass) |

### C. Minimal

| Pair | Minimum | Light | Dark |
|---|---|---|---|
| Key text on key cap | 4.5:1 | 15.64 (pass) | 15.08 (pass) |
| Key text on surface (outline) | 4.5:1 | 18.10 (pass) | 18.15 (pass) |
| Bar text on bar | 4.5:1 | 18.10 (pass) | 18.15 (pass) |
| Muted text on bar | 4.5:1 | 6.54 (pass) | 7.41 (pass) |
| Active toggle text on active toggle | 4.5:1 | 18.10 (pass) | 18.15 (pass) |
| Focus ring on surface | 3:1 | 18.10 (pass) | 18.15 (pass) |
| Accent on surface | 3:1 | 18.10 (pass) | 18.15 (pass) |
| Key border on surface | 3:1 | 1.00 (decorative) | 1.00 (decorative) |
| Bar border on surface | 3:1 | 1.44 (decorative) | 1.56 (decorative) |

### D. shadcn-like

| Pair | Minimum | Light | Dark |
|---|---|---|---|
| Key text on key cap | 4.5:1 | 18.15 (pass) | 14.48 (pass) |
| Key text on surface (outline) | 4.5:1 | 19.79 (pass) | 18.96 (pass) |
| Bar text on bar | 4.5:1 | 19.79 (pass) | 18.96 (pass) |
| Muted text on bar | 4.5:1 | 6.00 (pass) | 7.63 (pass) |
| Active toggle text on active toggle | 4.5:1 | 17.16 (pass) | 14.22 (pass) |
| Focus ring on surface | 3:1 | 4.85 (pass) | 5.44 (pass) |
| Accent on surface | 3:1 | 17.91 (pass) | 15.72 (pass) |
| Key border on surface | 3:1 | 1.26 (decorative) | 1.47 (decorative) |
| Bar border on surface | 3:1 | 1.26 (decorative) | 1.25 (decorative) |

Notes for the pick:

- **A**: uses the exact brand colors of the app. Key text, bar text and muted text pass 4.5:1 in both schemes; the accent and the
  focus ring pass 3:1 (light is 3.11:1, close to the limit, so avoid coral for long small text). The active toggle label is white on
  coral as in the app and **fails** 4.5:1 (3.11:1 light, 2.88:1 dark); `--ls-toggle-active-fg` can be overridden. Key borders and
  the bar divider are decorative. With no color signal A is dark (the others are light).
- **B**: the only variant whose key border and accent both pass 3:1 in both schemes.
- **C** and **D**: key borders are decorative on purpose (flat fill in C, hairline in D); all text pairs pass with a wide margin.
- Dark values of every variant pass all text pairs.

## Not shipped

Nothing here is part of the package: not in `files`, not built, not linted (`eslint.config.js` ignores `design/**`) and not formatted
(`.prettierignore` lists `design`). After the owner picks a variant (or a mix), the pick is written in `planning/requirements.md` and
stage 2 builds `tokens/tokens.json` from it; this folder can then be kept as a record or deleted.
