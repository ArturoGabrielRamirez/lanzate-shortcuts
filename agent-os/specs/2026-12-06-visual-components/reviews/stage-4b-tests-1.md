# Stage 4b tests, round 1 (2026-12-08, updated after the motion and offset round)

Branch `feature/shortcut-tooltip`, uncommitted. Result: **DONE** (no bug found). Stage status set to `ready for manual QA`.

## Update: layout centering round (2026-12-08)

The implementer replaced `left: 50%` plus `translate: -50%` with centering by layout (`inset-inline: calc(-1 * var(--_tooltip-max))`, `margin-inline: auto`, `inline-size: max-content`, `max-inline-size: var(--_tooltip-max)`) and added the token `--ls-tooltip-max-inline-size` (20rem): 26 `--ls-tooltip-*` variables. Nine tests failed on the old assumptions; they were rewritten to assert the new behavior, not loosened:

- `tests/tokens/build-theme.test.ts`: 26 variables by name (adds `max-inline-size`), listed among the lengths (needs a unit), new case that `--ls-tooltip-max-inline-size: 20rem;` is emitted.
- `tests/styles/tooltip-css.test.ts`: all 26 variables are used; the bubble caps with `--_tooltip-max: min(var(--ls-tooltip-max-inline-size), 90vw)` and `max-inline-size: var(--_tooltip-max)`, with no hard-coded `20rem`; the token is 20rem; centering by layout (equal negative `inset-inline`, `margin-inline: auto`, `max-content`; no `left`, `right`, `translate`, `transform` or physical inset in the rule and no `left:` or `right:` anywhere in the code, so LTR and RTL both center); arrow centered with `inset-inline: 0` and `margin-inline: auto` (no `left: 50%`); arrow, enter steps (0%, 45%, 100%) and exit rule translate vertically only (`translate: 0 ...`, `translate: 0 0`) with the same direction, travel, overshoot, scale and rotate tokens; outside no-preference the bubble has no translate at all; new test: all 6 `translate` declarations in the file start with `0` and none has a horizontal percentage, `translateX` or `-50%` in code (comments stripped).


- `tests/react/tooltip/shortcut-tooltip.test.tsx` (DOM, 54 tests, fake timers via `jest.useFakeTimers`)
  - structure: closed tree (wrapper, child first, `hidden` bubble, `role="tooltip"`, `data-*` and classes); same tree open and closed except `hidden` and `data-state`; placement, size, className; inner hint `data-hide-below="never"`, keys only; mac shows the command sign; `keys` undefined or `""` is label only and has no `aria-keyshortcuts`; invalid keys throw; StrictMode.
  - aria: `aria-describedby` is the bubble id (exists once, even closed); `aria-keyshortcuts` per platform (`Control+S`, `Meta+S`); existing describedby kept and appended; no duplicate across rerenders; blank value replaced; existing `aria-keyshortcuts` not overwritten; unique ids for two tooltips; child `ref` kept; child `key` kept (reordered list keeps nodes); child handlers and props kept; forwarding custom component; non-forwarding component; text child; Fragment child.
  - hover: default delay 0 opens and closes at once; delay 300 (299 ms closed, 300 ms open); leave before delay cancels; re-enter restarts the delay; delay `0`, `-5`, `NaN`, `Infinity` open at once; touch pointer ignored (with and without delay); pen opens; moving onto the bubble keeps it open (bubble is a wrapper descendant).
  - focus: focus opens at once even with a delay, blur closes; `:focus-visible` handling (below); blur to an element inside the wrapper is ignored; blur with no `relatedTarget` closes; hover and focus are independent.
  - Escape: closes, `defaultPrevented` is false; stays dismissed while hovered until the next enter; reopens on the next focus; other keys ignored; the `document` keydown listener is added only while open and removed on close and on unmount (spied add/remove counts); closed tooltip ignores Escape.
  - cleanup: unmount with a pending timer leaves 0 timers; unmount while open removes the listener.
  - independence from hint modes: `bar`, `inline`, `disabled` give the same markup and hover opens; switching mode while open changes nothing; works with no provider.
- `tests/react/tooltip/shortcut-tooltip-ssr.test.tsx` (no DOM, 5 tests): no `document`/`window`; closed server markup (hidden bubble, wired ids, `data-state="closed"`, `aria-keyshortcuts`) and no storage read even with a stored `inline` mode; no provider; invalid keys throw; a spawned process with throwing `document`/`window`/`localStorage`/`navigator` getters imports the barrel and renders.
- `tests/react/tooltip/shortcut-tooltip-hydration.test.tsx` (DOM, 3 tests): closed server markup hydrates with no recoverable error and stays closed; a mac client hydrates cleanly and then shows the command sign; the server `id` equals the client `id`.
- `tests/styles/tooltip-css.test.ts` (new file, 31 tests; rewritten for the owner-app match: 10px offset, arrow inset, keyframe enter, exit rules, 25 variables): `tooltip` last in `STYLE_FILES` and in the built sheet; every selector `:where`, no `!important`; every `var(--ls-*)` exists and all 25 tooltip variables are used; no literal colors outside forced-colors; closed state (no `display` on the content except the single top-level `[hidden]` guard, which is `display: none`, `opacity: 0` and the fade-out transition; `display` appears in a transition only with `allow-discrete`; no `@starting-style` anywhere; the open bubble has no transition and animates with `ls-tooltip-fade-in`); z from token; `max-content`, `min(20rem, 90vw)`, `text-wrap: balance`; keys recolored to white on transparent; physical `left: 50%` plus `translate: -50% 0`; top and bottom anchoring with the offset and `--_tooltip-dir` 1 and -1; hover bridge `block-size` equals the offset (not offset plus arrow), transparent, correct side; arrow rotated square with bg and radius tokens; arrow center inset `calc(50% - arrow-inset)` for top and `calc(-50% + arrow-inset)` for bottom, one rule per placement, not animated; gap margin; reduced motion: outside `no-preference` the bubble only fades (no translate other than the `-50% 0` centering, no scale, no rotate, no transform; the only keyframes there is `ls-tooltip-fade-in` with `opacity: 0`), `ls-tooltip-enter` exists only inside `no-preference` with steps 0%, 45%, 70%, 100%, every translate step keeps `-50%` horizontally and uses the direction, travel, overshoot, scale and rotate tokens, the exit rules (translate toward the element, exit scale, exit transition with `display ... allow-discrete`) are inside `no-preference`, `transform-origin` exists only inside `no-preference` (top `50% calc(100% + offset)`, bottom `50% calc(-1 * offset)`), every enter, exit and travel variable is read only inside `no-preference`, no `reduce` block; forced-colors; prefers-contrast.
- `tests/helpers/css-rules.ts` (edited): `@keyframes` blocks are no longer read as rules, so `from`, `to` and percentage steps are not mistaken for selectors (this fixed the `:where` checks in `styles-css.test.ts` and `tooltip-css.test.ts`); new `readKeyframes(css)` returns the steps with name, step, declarations and wrapping at-rules; new type `CssKeyframeStep` in `tests/helpers/types/css-rule.ts`.
- `tests/styles/contrast.test.ts` (edited): pair "tooltip text on tooltip" (`--ls-tooltip-fg` on `--ls-tooltip-bg`) asserted at the brand exception 3.11 light and 2.88 dark.
- `tests/tokens/build-theme.test.ts` (edited, `describe("tooltip variables")`, 11 test cases): exactly 25 `--ls-tooltip-*` variables in `:root` (list asserted by name); `--ls-tooltip-duration` is gone; every length carries a unit; every time (`enter-duration`, `exit-duration`, `fade-in-duration`, `fade-out-duration`) carries `ms` or `s`; offset is `10px` and never a bare number; owner values (radius, paddings, font size, arrow size 10px, arrow inset 2px, arrow radius 2px, z 150, white); motion values (travel `0.375rem`, enter 340ms with `cubic-bezier(0.2, 0.9, 0.3, 1)`, scale from 0.92 and peak 1.03, rotate -3deg and 2deg, overshoot 0.2, exit 130ms and scale 0.95, fades 120ms and 100ms); gap `0.5rem` and key border white at 60%; scales and rotations are in the shape the keyframes need; `bg` equals `--ls-color-accent` in light and dark; the dark block overrides only `bg` among tooltip variables; tooltip z above bar z.

### How `:focus-visible` answers in the DOM environment

happy-dom answers `matches(":focus-visible")` as `true` for any element focused with `.focus()`, so it cannot tell mouse focus from keyboard focus. A test documents this. The two other paths are covered by stubbing `Element.prototype.matches` (restored in `finally`): a `false` answer (mouse-like focus) does not open the tooltip; a throw (engine without the selector) counts as keyboard focus and opens it. The real engine behavior (click focus does not open it) is in the manual check.

## Runs

- Before this update the motion and offset CSS change left 14 failing tests (tooltip-css 11, the `:where` check in styles-css 1 and build-theme 3, overlapping through the keyframe steps and the old variable list).
- Layout-centering round: before the update 9 failing tests (tooltip-css 8, build-theme 1). After: `bun test tests/styles/tooltip-css.test.ts tests/tokens/build-theme.test.ts` 59 pass, 0 fail; `bun test` 1144 pass, 0 fail, 57 files; `bun run typecheck` clean; `bun run lint` clean; Prettier check on `tests/` clean. No library file touched.
- Earlier round: `bun test tests/styles/tooltip-css.test.ts`: 31 pass, 0 fail.
- `bun test tests/styles tests/tokens`: 143 pass, 0 fail.
- `bun test` (whole suite): 1142 pass, 0 fail, 57 files (the existing stage 1 to 4 tests keep passing).
- `bun run typecheck`: clean (src and tests configs). `bun run lint`: clean. Prettier check on `tests/` clean.
- `bun run build` / `check:package` not run: the code reviewer already ran the build and this stage's tests change no packaging; the manual check builds and packs it.
- No library file touched (src, tokens and scripts untouched by the tester).

## Findings

None blocking. One minor note:

1. **minor** `tests/react/tooltip/shortcut-tooltip.test.tsx` (`:focus-visible` tests): happy-dom cannot tell mouse focus from keyboard focus, so the "click does not open" behavior is only verified by stubbing `matches`. Covered by manual check step 7.

## Manual check (scratch app outside the repo, packed package)

The coordinator drives Chrome with the owner watching. Do not start a second dev server if the owner already has one.

### Setup

1. In the repo: `bun run build`, then `bun pm pack --destination C:\Users\user\code\scratch` (writes `lanzate-shortcuts-<version>.tgz`).
2. Outside the repo: `cd C:\Users\user\code\scratch`, `bun create vite ls-stage4b --template react-ts`, `cd ls-stage4b`, `bun install`, `bun add ..\lanzate-shortcuts-<version>.tgz`.
3. `src/main.tsx`: import `lanzate-shortcuts/theme.css` and `lanzate-shortcuts/styles.css` (drop `index.css`/`App.css`); render `<ShortcutProvider><App /></ShortcutProvider>` from `lanzate-shortcuts/react`. `App.tsx` (invented labels), with a body padding of at least 6rem so the bubble has room:
   - three mode buttons calling `setMode("bar" | "inline" | "disabled")` from `useHintMode()`;
   - `<ShortcutTooltip label="Save file" keys="mod+s"><button>Save</button></ShortcutTooltip>`;
   - `<ShortcutTooltip label="Open menu" placement="bottom"><button>Menu</button></ShortcutTooltip>` (label only);
   - `<ShortcutTooltip label="Slow help" keys="mod+h" delay={600}><button>Help</button></ShortcutTooltip>`;
   - `<ShortcutTooltip label="Compact" keys="mod+k" size="sm"><button>Small</button></ShortcutTooltip>`;
   - `<ShortcutTooltip label="A much longer label that should wrap onto two balanced lines when it reaches the cap" keys="mod+shift+l"><button>Long</button></ShortcutTooltip>`;
   - a button with `aria-describedby="note"` and `<p id="note">Existing description</p>`, wrapped by a `ShortcutTooltip`;
   - one `ShortcutTooltip` next to the top edge of the page and one inside `<div style={{overflow:"hidden", width:120}}>` (documented limits);
   - `<WithShortcut keys="mod+s"><button>Inline</button></WithShortcut>` beside the Save tooltip to compare in `inline` mode.
4. `bun run dev` in the scratch app (own port), open Chrome.

### Steps (coordinator drives, owner watches)

1. **Hover, no delay.** Hover Save: the coral bubble appears at once above the button, centered, with the arrow pointing at it, "Save file" and white key caps `Ctrl` `S` (outlined, translucent border). Move away: it closes at once.
2. **Bridge and hoverable.** Hover Save, slowly move the pointer up onto the bubble: it stays open the whole way (no flicker in the gap). Move off the bubble: it closes.
3. **Delay.** Hover Help: nothing for about 0.6 s, then it opens. Enter and leave quickly (under 0.6 s): it never opens.
4. **Keyboard focus.** Click on empty page, press Tab to Save: the bubble opens at once. Tab on: it closes. Tab to Help: opens at once (no delay on focus).
5. **Escape.** Open by hover, press Esc: it closes and the page does not scroll or lose focus; the pointer is still over it and it stays closed until you leave and re-enter. Same with keyboard focus: Esc closes, Shift+Tab then Tab reopens.
6. **Hover and focus together.** Tab to Save, then hover and leave it: it stays open while focused; blur closes it.
7. **Mouse click does not open by focus.** Move the pointer away, click Save (mouse focus): the bubble must not stay open from the focus alone (it may show from hover while the pointer is over it; move away: it closes and stays closed). This is the real `:focus-visible` check.
8. **Placement and offset.** Menu (`bottom`): the bubble is below, arrow on its top edge, label only (no keys), narrower. The bubble edge is 10px from the button and the arrow tip is about 5px from it (devtools: `--ls-tooltip-offset: 10px`, the arrow center 2px inside the bubble edge); check the same for `top`. The pointer crossing the 10px gap onto the bubble keeps it open (bridge).
9. **Size and wrapping.** Small is visibly smaller keys. Long wraps onto balanced lines and stays under about 20rem; narrow the window to under about 22rem: the bubble never exceeds 90% of the viewport.
10. **Three modes.** Click `bar`, `inline`, `disabled`: the tooltip behaves the same in each; only the `WithShortcut` inline hint comes and goes. Inspect Save: `aria-describedby` is the bubble id and `aria-keyshortcuts="Control+S"` in all three modes. The bubble is in the DOM with `hidden` while closed.
11. **Existing description.** Inspect the note button: `aria-describedby="note <bubble id>"`.
12. **Layering.** In `bar` mode open the contextual bar over the page area if present, and check the bubble draws above it (z 150 over 50). If the scratch app has no bar, skip and note it.
13. **Dark.** Set `data-ls-color-scheme="dark"` on `<html>`: bubble color becomes the slightly lighter coral, white text, key caps still outlined.
14. **Motion (enter and exit).** Chrome devtools, Rendering, "Emulate CSS media feature prefers-reduced-motion: no-preference". Record or slow the animation (Animations panel, 10% speed) on Save (`top`) and Menu (`bottom`):
    - enter 340ms: the bubble starts about 6px toward the element (below it for `top`, above it for `bottom`), small at scale 0.92 and transparent, overshoots about 1.2px away from the element at scale 1.03 with a slight tilt (-3deg), settles with a 2deg tilt at 70% and ends straight at scale 1, at rest and centered over the button (no horizontal jump at any frame);
    - the arrow moves with the bubble (it is part of it), no separate wobble;
    - the transform origin is the element side: the bubble grows from the button, not from its own center;
    - exit 130ms: it moves back about 6px toward the element, scales to 0.95 and fades, then disappears (it must not snap off before the fade);
    - quick re-hover during the exit: it reopens without a visual glitch.
    Then switch the emulation to `reduce`: the bubble only fades (120ms in, 100ms out), with no movement, scale or tilt, and the bubble stays centered.
15a. **Crisp borders and no scrollbar.** In Chrome open Save (and Long) and look closely at the key-cap borders (the 1px translucent outlines) at browser zoom 90%, 100% and 125% (Ctrl+minus, Ctrl+0, Ctrl+plus). The borders must be crisp and even on all four sides, not blurry or thicker on one side; compare with the old blur if a build is at hand. With the bubble open next to the right edge of the page (a tooltip button near the right edge, and with a very narrow window), the page must show no horizontal scrollbar and no scroll width growth (the negative insets must not create overflow); check at each zoom level. Note that the bubble remains centered over the button at each zoom.
15. **RTL.** Set `dir="rtl"` on `<html>`: the bubble is still centered over the button (not shifted), the arrow is centered.
16. **Limits.** Tooltip at the top page edge: the bubble goes off-screen (no flip, documented). Inside the `overflow: hidden` box: it is clipped (documented). Confirm nothing else breaks.
17. **Contrast look.** White on coral is the known brand exception (3.11 light, 2.88 dark); look at it and note whether the owner is happy.
18. **Forced colors.** Devtools Rendering, emulate `forced-colors: active`: the bubble uses system colors with a visible 1px border and arrow border.
19. **Cleanup.** In React devtools or by toggling a tooltip off in the app while open (conditional render), no console errors, and Esc afterwards does nothing.
20. **Reload.** Reload with the tooltip focused: no console errors (client-only app, so no hydration check here; hydration is covered by tests).

### Owner only (cannot be driven)

- Touch or phone: tap a button with a tooltip: the tooltip does not open from the tap (touch pointers are ignored) and the button still works; with a Bluetooth keyboard on the phone, Tab focus opens it.
- Screen reader (NVDA or VoiceOver): Tab to Save: the label is read as the description once, the shortcut is announced from `aria-keyshortcuts` (check it is not heard twice in an annoying way), the bubble itself does not steal focus. Note the decision in spec 4.8 and 7 if it is annoying.
- Real Mac keyboard: the bubble keys read the command sign and `aria-keyshortcuts` is `Meta+S`.
- Side by side with the real app tooltip (both open in two Chrome windows, same zoom, same button size): same coral, 4px radius, 12px/6px padding, 12px font, 10px arrow with a 2px radius, 10px offset, arrow tip about 5px from the element, z 150, no shadow. Play the enter and exit in both at 10% speed and compare the feel: overshoot, tilt, scale, 340ms enter, 130ms exit, the origin on the element side, in `top` and `bottom`. List any difference; the only remaining proposals are the label-to-hint gap (`0.5rem`) and the key border (white at 60%), plus `max-inline-size` 20rem, so a difference in the look of the bubble body or the motion points to a measurement to correct in `tokens.json`.
- Windows high-contrast and `prefers-contrast: more` on a real OS setting.

## Files touched

- `tests/react/tooltip/shortcut-tooltip.test.tsx` (new)
- `tests/react/tooltip/shortcut-tooltip-ssr.test.tsx` (new)
- `tests/react/tooltip/shortcut-tooltip-hydration.test.tsx` (new)
- `tests/styles/tooltip-css.test.ts` (new)
- `tests/styles/contrast.test.ts` (edited)
- `tests/tokens/build-theme.test.ts` (edited)
- `agent-os/specs/2026-12-06-visual-components/reviews/stage-4b-tests-1.md` (this report)
- `agent-os/specs/2026-12-06-visual-components/tasks.md` (stage 4b status)
