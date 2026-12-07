# Stage 2 tests, round 1 (2026-12-07)

Result: PASS. No blocking findings. Stage status: `ready for manual QA`.

## Tests added (gaps only; no existing test edited)

`tests/tokens/tokens-source.test.ts` (14 cases, no DOM, reads `tokens/tokens.json` and calls `buildTheme()`/`formatTheme()`):

- Source rules: every `$value` is a non-empty literal (string or number) with no `{reference}`; the only extension is `lanzate-shortcuts.dark`, a non-empty literal string; generated `--ls-*` names are unique.
- No value lost: `:root` has exactly the token set with the light values; `.dark` has exactly the tokens that declare a dark value, with those values; the `[data-ls-color-scheme="light"]` block has exactly the themed tokens with light values.
- `formatTheme` with synthetic tokens: a token without a dark value appears in `:root` only; a themed token is printed 3 times dark and 2 times light; oklch percent and alpha values are printed verbatim; with no tokens it still prints the five blocks with `color-scheme`.
- Variant A: every `--ls-*` name declared or used in `design/style-comparison/variants/a-industrial.css` (comments stripped, 61 names including the comment ones) exists in `tokens.json`. It skips with a message if the file is missing.

## Runs

| Run | Result |
| --- | --- |
| `bun run typecheck` | green |
| `bun run lint` | green |
| `bun run format:check` | green |
| `rm -rf dist; bun test` (CI order, no dist) | 793 pass, 12 skip (the two dist files, with their messages), 0 fail, 805 tests in 42 files |
| `bun run build` then `bun run test:dist` | green; 10 pass, 0 fail |
| `bun run check:package` | exit 0 (publint "All good!", attw green, `./theme.css` excluded as designed) |
| `bun scripts/build-tokens.ts` twice | `dist/theme.css` byte-identical both times and identical to the one from `bun run build` (sha256 `01763d9d...f45400`) |

Before my additions the suite was 782 pass, 12 skip, 0 fail.

## Findings (none blocking)

1. Not a failure, a design note: the generator does not fail loudly on a token with a `{reference}` or on a dark extension that is not a string. Style Dictionary resolves a reference silently (no value transforms, so it would print the resolved value), and `readDark` returns `null` for a non-string dark value, so the dark value would be dropped without an error. The protection is the source-rule tests above (they fail on either), not the generator. If you want the generator itself to throw, that is a small code change in `scripts/format-theme.ts` (stage 2 follow-up or later); I did not touch it.
2. An "unknown scheme" cannot happen at runtime: `Scheme` is a TypeScript type only, so it is enforced by `typecheck`. An unknown extension key is covered by the source-rule test.
3. Variant A is dark by default while the library `:root` is light. This is intended (documented in spec), so the test checks names only. Values were compared by the code review.

## Manual check (owner)

All commands from the repo root. Build first: `bun run build` (it creates `dist/theme.css`; `dist/` is not committed).

### 1. Read the generated file

1. Open `dist/theme.css` in your editor.
2. Confirm the first line is `/* Generated from tokens/tokens.json. Do not edit. */`.
3. Confirm five blocks in this order: `:root`, `@media (prefers-color-scheme: dark) { [data-ls-color-scheme="auto"] ... }`, `.dark`, `[data-ls-color-scheme="dark"]`, `[data-ls-color-scheme="light"]`. Each has `color-scheme:` as its first line. There is no bare `@media` block and no `:root:not`.
4. Confirm the three dark blocks list the same lines.

### 2. Compare a few values with variant A

Open `design/style-comparison/variants/a-industrial.css` next to `dist/theme.css`. Compare:

- `--ls-color-accent`: light `oklch(0.68 0.18 35)` (theme `:root`), dark `oklch(0.70 0.18 35)` (theme `.dark`). In variant A, dark is the first block and light is the `[data-ls-color-scheme="light"]` block.
- `--ls-key-bg`: light `oklch(0.96 0.01 80)`, dark `oklch(0.25 0.007 34.298)`.
- `--ls-bar-bg`: `oklch(95.162% 0.0244 83.39 / 70%)` in light (the percent form must stay as written).
- `--ls-bar-separator`: `"\00b7"` (with quotes).
- `--ls-toggle-active-fg`: white in both schemes (intended change from variant A).
- Intended differences only: white active toggle text, light muted `oklch(0.54 0.013 58.071)`, icon stroke 2px, and 8 extra variables.

To compare against the app, open the real mode toggle of the app and check that the spacing matches: gap and padding 0.25rem, border 1px, option radius 0, mark 0.375rem, letter spacing 0.05em, icon sizes 0.875rem and 1rem.

### 3. Try it in a plain HTML page

1. Create a folder outside the repo, for example `theme-try/`, with `theme.css` copied from `dist/theme.css`, and an `index.html`:

```html
<link rel="stylesheet" href="theme.css" />
<style>
  .sample { background: var(--ls-color-surface); color: var(--ls-color-text); border: 1px solid var(--ls-color-border); padding: 1rem; }
  .accent { background: var(--ls-color-accent); color: var(--ls-toggle-active-fg); padding: .25rem .5rem; }
</style>
<div id="root" class="sample">
  <p>Sample text <span class="accent">Active</span></p>
</div>
```

2. Open the file in a browser (double click; no server needed). Test each signal by editing the `<div>` and reloading, or from the dev tools Elements panel:
   - No attribute: light (cream/white, dark text). With the OS in dark mode it must still be light.
   - `data-ls-color-scheme="auto"`: follows the OS. Switch the OS (or dev tools "Emulate prefers-color-scheme") between light and dark and see it change.
   - `data-ls-color-scheme="dark"`: always dark, even with the OS in light.
   - `class="dark"` (add to the div): dark.
   - `data-ls-color-scheme="light"` on the div inside a `.dark` parent: light again.
   - Check that form controls and scrollbars follow `color-scheme`.

### 4. Override one variable

1. In the same page add `<style>:root { --ls-toggle-active-fg: oklch(0.15 0.004 49.25); }</style>` after the link. The "Active" text turns dark on the coral.
2. Also try overriding on one element only: `<div style="--ls-color-accent: oklch(0.6 0.2 260)">`. Only that subtree changes color; the dark/light blocks do not undo it unless they set the same variable on the same element.

### 5. Not covered by tests

- Visual look of hints and bar: nothing renders them yet (stages 3 and 4).
- Real Mac keyboard, non-US layout, screen reader, mobile: not relevant to this stage (CSS file only). They apply from stage 4.
- Contrast was checked by computation (WCAG); an eyeball check of white on coral (3.11:1 light, 2.88:1 dark, a recorded brand exception) is yours to accept.
