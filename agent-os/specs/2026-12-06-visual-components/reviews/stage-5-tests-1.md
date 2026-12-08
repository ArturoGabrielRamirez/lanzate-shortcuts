# Stage 5 tests, round 1 (2026-12-08)

Result: DONE. No library bug found. Stage status set to `ready for manual QA`.

## Tests written

New files (all `bun:test`; DOM files import `setupDom`/`cleanupDom` from `tests/dom.ts`, core and SSR files do not):

- `tests/react/bar/select-bar-entries.test.ts` (no DOM, 8 cases): empty input; entry plus resolved label; drops undefined and
  empty labels; registry order (newest first, top scope first); `scopes` filter (one, several, `[]`, unknown, `undefined`);
  label only through `getLabel` (a `resolveLabel` registry); `getLabel` returning `undefined` drops the entry; input not mutated.
- `tests/react/bar/shortcut-bar.test.tsx` (DOM, 62 cases):
  - mode gate: renders in `bar`; `null` in `inline` and `disabled`; no `registry.subscribe` call at all in those two modes
    (spy); in `bar` it subscribes and switching to `inline` unsubscribes everything it subscribed; live bar to inline to bar.
  - empty state: no shortcut, only unlabeled, `scopes` matching nothing give an empty container; appears on first labeled
    register and disappears on unregister.
  - entries: `ul`/`li` structure and slots, labels and key hints (`Ctrl+O`, `⌘S` on mac), `hideBelow="never"` on the inner hint,
    unlabeled dropped, registry order, `scopes`, shadowed shortcut (same combination) not listed, same label twice kept once each.
  - labels: `resolveLabel` through `registry.getLabel`; resolved empty label dropped; heading is the `label` prop (node allowed),
    no heading element for `undefined`, `null`, `false`, `""`; no library text.
  - accessible name: `aria-labelledby` points at the heading id; none without heading; caller `aria-label` suppresses it;
    caller `aria-labelledby` wins with and without heading; two bars have two ids; no `aria-live`; the separator dot is not in the DOM.
  - attributes: defaults (`bottom`, `inline`, `md`, `subtle`, `touch`, class `ls-bar ls-bar--bottom`); `data-position` and
    `ls-bar--<position>` for the four positions; `data-layout` and `ls-bar--stacked`; `size="sm"` (`data-size`, `ls-bar--sm`,
    inner hints `data-size="sm"`); `data-tone` for `subtle` and `normal` with no tone class; `data-hide-below` for the five
    values; `className` appended; rest props reach the root; `role` and `data-*` cannot be overridden; ref forwarded; ref null
    when nothing renders.
  - live updates: pushing and popping a scope through `useShortcutScope`; an exclusive scope; unregister one; `handle.update`
    label; disabled shortcut not listed; two providers stay independent.
  - cleanup: unmount removes every subscription; StrictMode renders one bar.
- `tests/react/bar/shortcut-bar-ssr.test.tsx` (no DOM, 4 cases): no `document`/`window`; `renderToString` is `""` with a stored
  `bar` mode and labeled shortcuts (server snapshot empty, storage never read), with a stored `inline` mode, and with no
  provider; a child Bun process that throws on any `document`/`window`/`localStorage`/`navigator` read imports the barrel and renders.
- `tests/react/bar/shortcut-bar-hydration.test.tsx` (DOM, 3 cases): server `""`, stored `bar` shows the bar after hydration with
  no recoverable error and a matching `aria-labelledby`; stored `inline` and `disabled` hydrate with no error and no bar.
- `tests/styles/bar-css.test.ts` (in process, `buildStyles()` and `src/styles/bar.css`, 27 cases): every selector one `:where(...)`
  with `::before` outside; no `!important`; no animation, transition or keyframes; the shared fixed-position rule; `bottom`
  centered by layout with no translate; `bottom-start`/`bottom-end` logical insets and `max-inline-size: calc(100% - 2 * var(--ls-bar-offset))`
  declared after the base cap; `static` has no rule and the root rule has no positioning declaration; no physical left/right or
  transform; `tone="normal"` is one rule that only reassigns the four `--ls-bar-*` variables (to `--ls-color-muted`, opacity 1)
  and every one of them is read by the dimmed rules; no `subtle` rule; hide-below rules and breakpoints, `never` has none, they
  come after the base; every `var(--ls-*)` exists in `buildTheme()`; no literal color outside forced-colors; the only literal
  lengths are the two 1px borders; sizing properties come from variables; one `z-index` from `--ls-bar-z`; the separator is CSS;
  stacked uses `order: -1` and a column; forced-colors and prefers-contrast blocks.
- `tests/tokens/bar-tokens.test.ts` (5 cases): `buildTheme()` resolves (a Style Dictionary warning would throw); each new length
  has its exact value and a unit; letter spacing `0.025em`, opacity `0.35` and z `50` are plain; `--ls-font-sans`; dimmed colors
  keep their alpha and differ in dark.

Edited files:

- `tests/styles/contrast.test.ts`: three subtle-tone rows asserted at the known ratios as documented brand exceptions (heading
  2.22 light / 3.28 dark, stacked key caps 1.91 / 2.63, stacked entry labels 1.56 / 1.88, the last through the muted color at
  `--ls-bar-label-opacity`), and a `tone="normal"` block asserting muted text on the composited bar is at least 4.5:1 and
  equals 4.60 light / 7.19 dark. The measured ratios matched the owner-decision numbers exactly.
- `tests/helpers/types/pair.ts`: new optional `opacity` field (token name of an element opacity applied to `fg`).
- `tests/styles/tooltip-css.test.ts`: the stale "tooltip is last" assertion now asserts the list order `with-shortcut`, `tooltip`,
  `bar` (bar last) and that the built sheet orders `.ls-with-shortcut`, `.ls-tooltip`, `.ls-bar`.

## Runs

- `bun test` on the new files: 8 + 62 + 4 + 3 + 27 + 5 all pass. Contrast file: 34 pass.
- `bun test` (whole suite): 1265 pass, 0 fail, 63 files (was 1144 + 1 fail before this stage's tests).
- `bun run typecheck`: clean. `bun run lint`: clean. `bun run format:check`: clean (after `prettier --write` on my files only).
- No library file was touched.

## Findings

None blocking. Two observations, no action required:

1. minor `src/react/bar/shortcut-bar-content.tsx`: a shadowed shortcut (same combination, same scope) is not in the bar because
   the bar lists `getActiveShortcuts()`; this matches "only what can fire" and is now pinned by a test.
2. minor (carried from review 1, findings 2, 5, 6) no test covers wrapped-row separator placement or `sm` stacked key caps;
   they are visual, so they are in the manual steps below.

## Questions for the user

None.

## Manual check

Where: a scratch app OUTSIDE the repo (for example `C:\Users\user\scratch\bar-check`, a Vite or any React 19 app) that uses the
packed package, not the source. The coordinator drives Chrome with the owner watching; owner-only items are at the end.

Setup:

1. In the repo: `bun run build`, then `bun pm pack` (or `npm pack`). Note the `.tgz` path.
2. In the scratch app: `bun add <path-to>.tgz`, `bun add react react-dom` if missing.
3. In the entry file import `lanzate-shortcuts/theme.css` and `lanzate-shortcuts/styles.css`.
4. Mount `ShortcutProvider`. Add a `Page` component with `useShortcut("mod+s", save, { label: "Save" })`,
   `useShortcut("mod+k", search, { label: "Search" })` and one unlabeled `useShortcut("mod+u", noop)`. Add a `Dialog` component
   toggled by a button that calls `useShortcutScope("dialog")` and `useShortcut("escape", close, { label: "Close", scope: "dialog" })`.
   Render `<ShortcutBar label="Quick keys" />` and a button row with `setMode` calls (`registry.hintMode.setMode("bar" | "inline" | "disabled")`)
   or the three-mode controls if you do not have them yet.
5. Run the scratch app's own dev server (do not start one in the repo). Open it in Chrome at desktop width.

Checks, in order:

1. Mode `bar`: a floating pill at the bottom center, heading QUICK KEYS (uppercase, dim), then `Search Ctrl+K` and `Save Ctrl+S`
   (newest first), a middle dot between entries, no `Ctrl+U` (unlabeled). The page color shows through (70% background) and
   is blurred behind. Compare with the owner's app header look.
2. Mode `inline`: the pill disappears completely (DevTools Elements: no `[data-slot="bar"]`). Mode `disabled`: same. Back to `bar`: it returns.
   Reload in each mode: the mode persists and the bar follows it.
3. Open the Dialog: the bar shows `Close Esc` first, then the others. Close it: `Close` leaves. Remove all labeled shortcuts
   (comment them out): the pill disappears, no empty pill.
4. Positions: set `position` to `bottom-start` (bottom left, 16px from both edges), `bottom-end` (bottom right), `static` (in normal flow, no
   fixed position; DevTools computed `position: static`). Switch the page to `dir="rtl"` on `<html>`: start and end flip sides.
5. Overrides with no `!important`: with `position="static"` add your own class (`margin: 2rem auto`). Set `--ls-bar-offset: 3rem`
   on `:root` and confirm the fixed bar moves up. In DevTools check no declaration of the library has `!important`.
6. `layout="stacked"`: each entry is a column with the key above its label, small and dim, dot between columns. Narrow the window
   until the list wraps: the first item of a new row may show a leftover dot at the row start (known, cosmetic). Check `size="sm"`
   (key caps keep the same height in stacked, entry labels smaller in inline).
7. `tone`: default `subtle` is the dim look. `tone="normal"`: heading, stacked key caps and stacked labels become the full muted
   color (clearly more readable). In DevTools, `data-tone` flips and only `--ls-bar-label-fg`, `--ls-bar-key-fg`,
   `--ls-bar-key-sep-color` and `--ls-bar-label-opacity` change on the bar.
8. Dark scheme: add `class="dark"` to `<html>` (and test `data-ls-color-scheme="dark"`). Check both tones read correctly.
9. Wide content: with `position="bottom-start"` add 12 labeled shortcuts and narrow the window: the pill stays inside the viewport
   (it is capped at the width minus both offsets).
10. Device mode in Chrome at 360 px with a mouse (desktop): the bar still shows with the default `hideBelow="touch"`. Then set
    `hideBelow="md"`: it hides below 768 px and returns above it. `hideBelow="never"` never hides.
11. Chrome emulation of a touch device (Toggle device toolbar, a phone preset with touch): default `touch` hides the bar.
12. Forced colors: DevTools Rendering tab, "Emulate CSS media feature forced-colors: active": the bar uses system colors with a
    visible border and no blur. Also "prefers-contrast: more": text becomes full strength.
13. Accessibility tree (DevTools Accessibility pane): the bar is a `group` named by the heading text (or by your `aria-label`
    when set); the dots are not in the tree; no live region.
14. Tab through the page: the bar adds no tab stops and never takes focus.

Only the owner can do:

- Touch and a real phone: confirm the default hides the bar on a real phone and shows on a laptop.
- Screen readers (NVDA/JAWS on Windows, VoiceOver on Mac and iOS, TalkBack): the group is announced with its name, the list items
  read "Search, Ctrl K" style, and a scope change is not announced (no `aria-live`).
- A real Mac keyboard: the hints read `⌘K` and `⌘S`, and pressing `⌘S` fires the shortcut.
- A non-US keyboard layout (for example Spanish or German): the labels still match the physical key the user presses.
- IME composition while the bar is visible (no effect expected on the bar).
