# Stage 4 tests, round 1 (2026-12-08)

Branch `feature/with-shortcut`, uncommitted. Tested after `reviews/stage-4-code-review-1.md` and its small fix round (the badge sets the default `title` only when the caller gave no `title`, `aria-label` or `aria-labelledby`; `with-shortcut.tsx` builds the badge element once).

Result: DONE. No bug found in library code. Stage 4 status set to `ready for manual QA`.

## Tests written

Core tests need no DOM; React tests use `setupDom` / `cleanupDom` like the stage 3 files.

| File | Cases |
|---|---|
| `tests/react/hint/shortcut-badge.test.tsx` (31) | Structure (`span[role=img] > one kbd`, main key only, no separator, long key name, single key, never `aria-hidden`, StrictMode). Default name: `aria-label` and `title` are `Ctrl + K` (other) and `⌘ + K` (mac), also through a stubbed `navigator.platform` (Mac and Win), `⇧ + ⌘ + K`, updates when `keys` changes. Caller rules on both platforms: caller `aria-label` wins and no default `title`; caller `aria-labelledby` wins and no library `aria-label` and no `title`; caller `title` wins and `aria-label` stays the combination; `aria-label` + `title` both kept. `size`, `variant`, `hideBelow` default `never` and each value. `className`, rest props, library `data-*` and `role` win over rest props, object and callback ref. Renders in `bar`, `inline`, `disabled`. Invalid keys throw (error boundary). |
| `tests/react/hint/with-shortcut.test.tsx` (70) | **end**: output is exactly the child in `bar` and `disabled` (innerHTML equals a bare render, no `[id]`); same with `visible={false}` in `inline`; `inline` hint is the next sibling, `data-placement="end"`, no wrapper, never `aria-hidden`; Mac `⌘K`; add and remove across mode changes. **appearance/content/size/variant/hideBelow**: `badge`, `label-and-keys`, `keys` ignores label, `sm`/`outline` on hint and badge, default `hideBelow="touch"` on hint, badge and corner badge, explicit `never`. **aria**: `aria-keyshortcuts` `Control+K` / `Meta+K`; `aria-describedby` equals the hint id and the id exists once; append to an existing value (`help other <id>`); a child that already lists the hint id gets no duplicate (rerender with the id in the value, and as the only value); blank value replaced; existing `aria-keyshortcuts` kept; `ariaKeyShortcuts={false}` skips both; absent with no id in `bar`, `disabled`, `visible={false}`; existing `aria-describedby` untouched in `bar`; attributes removed when leaving `inline`; two instances get different ids; child `ref` kept; keyed list keeps its nodes. **children that cannot take attributes**: non-forwarding component (hint present, not `aria-hidden`, no attribute), forwarding component (gets both), text child, number and `null` child, Fragment child, array of children (no attribute, no throw). **identity**: for `end` and each of the four corners, the input node, its value and focus survive `bar`, `inline`, `disabled`, `bar`, `inline`, `bar`; a `details` element keeps its open state. **corners** (x4): wrapper span `data-slot`, `data-placement`, class, child first, badge with `data-placement` and `ls-with-shortcut__hint`; wrapper stays and hint absent in `bar` and `disabled` with no id and no aria; the inert wrapper carries only `class`, `data-placement`, `data-slot`; `visible={false}`; `appearance` and `content` ignored; `size`, `variant`, default `touch` on the badge; only the badge has `data-hide-below` (wrapper and child stay); `wrapperClassName` joined, ignored for `end`; aria same as `end` (mac, append, `ariaKeyShortcuts={false}`); badge named `Ctrl + K`; text child; switching `end` to a corner remounts once (documented). `end` has no wrapper in any mode. **hooks and cleanup**: props flipping keep hook order, `keys` change, invalid keys throw in all three modes, StrictMode, unmount leaves no node, a mode change after unmount does not throw. |
| `tests/react/hint/with-shortcut-ssr.test.tsx` (9, no DOM) | No `document`/`window`; `end` server markup is exactly the child even with a stored `inline` mode (storage never read); corner server markup is the inert wrapper and the child; no provider; invalid keys throw; a subprocess with `document`, `window`, `localStorage`, `navigator` throwing on read imports the barrel and renders `WithShortcut` (end and corner) and `ShortcutBadge`; badge prints `Ctrl + K` name and title with a mac registry, caller name and title printed as given, invalid keys throw. |
| `tests/react/hint/with-shortcut-hydration.test.tsx` (12) | Stored `inline`: server HTML is the child, hydration has no recoverable error, then the hint appears and `aria-describedby` equals its id; Mac client shows `⌘K` and `Meta+K`; stored `bar`/`disabled` leave the output unchanged; four corners with stored `inline` (wrapper kept from the server, badge added, no mismatch) and corner with stored `disabled`; the `useId` hint id is the same across two separate hydrations of the same tree and different per call site; same id after leaving and returning to `inline`; StrictMode client; badge name switches from `Ctrl + K` to `⌘ + K` with no mismatch. |
| `tests/styles/badge-with-shortcut-css.test.ts` (20, in process) | `STYLE_FILES` starts `base, hint, badge, with-shortcut` and the built CSS keeps that order; every selector of `badge.css` and `with-shortcut.css` is `:where`-wrapped; no `!important`; every `var(--ls-*)` exists in `buildTheme()`; `--ls-hint-corner-offset` is `-0.25rem`; wrapper `position: relative; display: inline-block`; the four corner selectors share one rule (`position: absolute`, `pointer-events: none`); each corner uses the logical `inset-block-*` / `inset-inline-*` with the corner offset variable; no physical `left`/`right`/`top`/`bottom`; the `end` rule is margin plus vertical align only; no rule hides the wrapper (only the badge has `display: none` rules); badge hide rules for `touch`, `sm`, `md`, `lg` with the documented queries and after the badge `display` rule; forced-colors and prefers-contrast blocks; min inline size on the key. |
| `tests/helpers/registry-bin.tsx` + `tests/helpers/types/registry-bin.ts` | Shared helper (used by three files): makes registries, renders in a provider, disposes them. It always sets the mode explicitly (default `bar`) because the default store persists in `localStorage` and leaked `inline` between tests. |

Not edited: any existing test (the implementer's edit of `styles-css.test.ts` was reviewed and kept as is).

## Runs

- `bun test` on the new files: badge 31, with-shortcut 70, ssr 9, hydration 12, css 20, all pass.
- `bun test` (whole suite): 1030 pass, 0 fail, 53 files (888 before the new files, so 142 added). `tests/core-env.test.ts`, `tests/smoke.test.ts` and the stage 3 hint tests still pass.
- `bun run typecheck`: clean (one type error in my callback-ref test was fixed in the test).
- `bun run lint`: clean. `bun run format:check`: clean.
- `bun run build` / `check:package` not run: stage 4 changes no export map or packaging files, and the manual check below builds the package.

## Findings

No blocking or important findings.

1. minor, `tests/react/hint/with-shortcut-hydration.test.tsx` (limit of the test, not a bug): a `useId` id cannot be compared between the server and the client for the hint itself, because the server never renders the hint (the first render is always the default `bar` mode). The test proves the id is deterministic per tree position across independent hydrations, the hint is absent from the server HTML, and `aria-describedby` and the hint id match after hydration. There is no mismatch path to guard.
2. minor (note): a mode set by one test leaked to the next through the default `localStorage` store while writing these tests. This is expected behavior of the persisted store, not a library bug, and the shared helper now sets the mode explicitly.
3. minor (from the code review, still open, no action needed): the default badge `title` rule now matches finding 1 of the code review (only when no caller label); the tests assert it.

## Questions for the user

None.

## Manual check (scratch app outside the repo, packed package)

The coordinator drives Chrome. Do not start a second dev server if the owner already has one. Real Mac `⌘`, a non-US layout, a screen reader and a phone cannot be driven by the coordinator; they are in the "owner only" list at the end.

### Setup

1. In the repo: `bun run build`, then `bun pm pack --destination C:\Users\user\code\scratch` (writes `lanzate-shortcuts-<version>.tgz`).
2. Outside the repo: `cd C:\Users\user\code\scratch`, `bun create vite ls-stage4 --template react-ts`, `cd ls-stage4`, `bun install`, `bun add ..\lanzate-shortcuts-<version>.tgz`.
3. Replace `src/main.tsx` and `src/App.tsx` with the page below (invented labels), delete `src/index.css` and `src/App.css` imports:
   - `main.tsx`: import `lanzate-shortcuts/theme.css` and `lanzate-shortcuts/styles.css`; render `<ShortcutProvider><App /></ShortcutProvider>` from `lanzate-shortcuts/react`.
   - `App.tsx`, with a small `useShortcut("mod+k", ...)` for each key used below so the shortcuts really work:
     - a row of three mode buttons calling `setMode("bar" | "inline" | "disabled")` from `useHintMode()` (the toggle component is stage 6a, not available yet);
     - `<WithShortcut keys="mod+k"><button>Search</button></WithShortcut>`;
     - `<WithShortcut keys="mod+j" appearance="badge"><button>New item</button></WithShortcut>`;
     - `<WithShortcut keys="mod+s" label="Save" content="label-and-keys"><button>Save</button></WithShortcut>`;
     - `<WithShortcut keys="mod+u"><input defaultValue="" placeholder="Type here" /></WithShortcut>`;
     - four corner examples: a nav `<a href="#">Home</a>` with `placement="top-start"`, an icon button (`<button aria-label="Open">+</button>`) with `placement="top-end"`, one with `bottom-start`, one with `bottom-end`;
     - `<WithShortcut keys="mod+p" hideBelow="never" placement="bottom-end"><button>Print</button></WithShortcut>`;
     - a button with `aria-describedby="note"` and `<p id="note">Existing description</p>`, wrapped by `<WithShortcut keys="mod+d">`;
     - `<ShortcutBadge keys="mod+shift+k" />` on its own and `<ShortcutBadge keys="mod+k" aria-label="Open search" />`;
     - one `<div style={{overflow:"hidden", width:120}}>` holding a `bottom-end` corner example.
4. `bun run dev` in the scratch app (its own port, not the owner's), open it in Chrome.

### Steps

1. **Three modes.** Click `bar`: the DOM (Elements panel) has only your buttons, no hint, no extra element next to `end` placements. Click `inline`: a hint appears right after Search, New item (a single `K`-style badge), Save (`Save` then keys) and the others. Click `disabled`: the hints disappear again, same as `bar`.
2. **Visual look of the hints.** In `inline`, check in light and dark (set `data-ls-color-scheme="dark"` on `<html>` in devtools): key caps are readable, spacing before the hint is about 0.5rem, the badge is a square with the main key, no clipped text. Try `size="sm"` and `variant="outline"` on one example.
3. **DOM in `bar` and `disabled` (end).** Inspect Search: no `aria-describedby`, no `aria-keyshortcuts`, no `id`. In `inline`: `aria-keyshortcuts="Control+K"` and `aria-describedby` equal to the id of the hint span.
4. **Existing description.** In `inline`, the button with `aria-describedby="note"` shows `note <hint id>` in the attribute. Back to `bar`: it is `note` again.
5. **Input and focus.** Type `hello` in the input, leave the caret in it, click the mode buttons through `inline`, `disabled`, `bar` with the keyboard (Tab to a mode button and press Enter, then Shift+Tab back) or with `setMode` from the console helper; the input text stays and, when you return, the same input element (mark it in devtools with `$0` and compare). Also try the same with a corner-wrapped input.
6. **Corners.** In `inline`: the key sits on the corner (about 4px outside the box). In `bar` and `disabled` only an inert span wraps the element (inspect it: only `class`, `data-slot`, `data-placement`). Click the element through the badge area: the click reaches the button or link (`pointer-events: none` on the badge). Tab focus ring still works.
7. **Clipping.** In the `overflow: hidden` box, the `bottom-end` badge is clipped at the box edge. This is the documented limit; confirm it behaves that way and nothing else breaks.
8. **RTL.** Set `dir="rtl"` on `<html>`: the `end` hint appears on the left of the element and `bottom-end` moves to the bottom-left, `top-start` to the top-right.
9. **Touch hiding.** Chrome devtools device mode, pick a phone (coarse pointer, no hover), reload: the library-placed hints (default `hideBelow="touch"`), including the corner badges, are hidden, while the corner wrapper spans stay and the layout does not jump. The `Print` example (`hideBelow="never"`) and the standalone `ShortcutBadge` stay visible. Switch back to desktop: they return.
10. **Badge name and title.** Hover the standalone `ShortcutBadge keys="mod+shift+k"`: the native tooltip reads `Ctrl + Shift + K`. In the Accessibility panel its name is `Ctrl + Shift + K` and its role is image. The one with `aria-label="Open search"` is named `Open search` and shows no tooltip.
11. **Shortcut keys still work.** Press `Ctrl+K`, `Ctrl+J`: your handlers run in every mode (the hints are only a description).
12. **Reload.** In `inline`, reload the page: the hint appears after load with no hydration warning in the console (the app is client-only, so this only checks there are no console errors).
13. **Custom component child.** Wrap a custom component that does not forward props: the hint still shows and is not `aria-hidden`; no attributes are added to its root.

### Owner only (cannot be driven)

- Real Mac keyboard: the hints and the badge name read `⌘`, `aria-label` `⌘ + K`, `aria-keyshortcuts="Meta+K"`.
- Non-US layout (for example Spanish or German): `mod+k` and a punctuation shortcut still trigger; the hint shows the same label as in the registry.
- Screen reader (NVDA or VoiceOver): focus the Search button in `inline` mode: the shortcut is read once, not twice in a bothersome way (`aria-keyshortcuts` plus the description). Focus the standalone badge: it reads `Ctrl + Shift + K`, not only `K`. If the double announcement is annoying, record the decision in spec 4.4 and 7 (stage 4 manual check item 5).
- A real phone or tablet: hints hidden; with a Bluetooth keyboard the documented `touch` limitation applies (hints stay hidden unless `hideBelow="never"`).
- `prefers-contrast: more` and Windows high-contrast: badge and key caps stay readable (rules exist and are tested, the look is not).

## Files touched

- `tests/react/hint/shortcut-badge.test.tsx` (new)
- `tests/react/hint/with-shortcut.test.tsx` (new)
- `tests/react/hint/with-shortcut-ssr.test.tsx` (new)
- `tests/react/hint/with-shortcut-hydration.test.tsx` (new)
- `tests/styles/badge-with-shortcut-css.test.ts` (new)
- `tests/helpers/registry-bin.tsx` and `tests/helpers/types/registry-bin.ts` (new)
- `agent-os/specs/2026-12-06-visual-components/reviews/stage-4-tests-1.md` (this report)
- `agent-os/specs/2026-12-06-visual-components/tasks.md` (stage 4 status)
