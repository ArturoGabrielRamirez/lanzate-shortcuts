# Stage 1 tests, round 1

Verdict: PASS. No automated tests apply (static design page). Regression and static checks are green. Manual check is pending for the owner.

## Tests written
None. Stage 1 only adds `design/style-comparison/` (HTML, CSS, one tiny JS file). There is no library code to test.

## Regression runs
| Command | Result |
|---|---|
| `bun test` | 745 pass, 9 skip, 0 fail (754 tests, 38 files) |
| `bun run typecheck` | OK |
| `bun run lint` | OK |
| `bun run format:check` | All files use Prettier code style |
| `bun run build` | OK (JS and DTS build success) |
| `bun run check:package` | publint and attw: node16 CJS/ESM and bundler green; node10 ignored (as before) |

## Scope check (`git status`)
Changed: `.prettierignore`, `eslint.config.js`, `agent-os/specs/2026-12-06-visual-components/tasks.md`.
New: `design/` and the code review file. Nothing under `src/`, `tests/` or `package.json`. `dist` is not tracked. Scope matches.

## Static checks on `design/style-comparison`
- Local references: `index.html` links `compare.css`, the four `variants/*.css` and `compare.js`; all exist. Anchors `#variant-a..d` match section ids. No `url()`, no `@import`.
- Network: no `http(s)://` and no CDN in any file. OK.
- Variable names: each of the four variant CSS files defines 33 unique `--ls-*` names, and the sets are identical (diff against A is empty for B, C and D). OK.

## Findings
No blocking findings. Notes carried over from the code review (not defects of this stage): variant A light accent is 2.68:1 on the surface (below 3:1); `sm` label/badge/bar/toggle are not styled in any variant (stages 3 and 4).

## Manual check (owner, not covered by tests)
Where: open `design/style-comparison/index.html` directly from disk (double click, or `file:///C:/Users/user/code/NextJS/lanzate-shortcuts/design/style-comparison/index.html`). No server needed. Open the browser console (F12) first.

1. Load. The console must show no errors and no failed requests (all four variants and the header load). Nav links A, B, C, D must jump to each section.
2. Color scheme switches (header, "Color scheme signal"), try each on every variant:
   - "none (light)": light look.
   - "attribute light": same as none.
   - "attribute dark": dark look on all four variants.
   - ".dark class": dark look, same as attribute dark.
   - "attribute auto (OS)": follows the OS. Switch Windows between light and dark (Settings, Personalization, Colors) and confirm the page follows. Back to "none" must return to light.
   - The pressed button must change each time.
3. Width switches (360, 768, 1280). Check no horizontal scroll or clipped key caps or bar at 360. Hide-below rows: at 360 the sm, md, lg and touch options disappear; at 768 lg and touch disappear; at 1280 all show. Also resize the real window to confirm nothing breaks between sizes.
4. Platform switch: "Mac" must show the command symbol key caps (⌘) and "Windows / Linux" must show Ctrl with a `+` separator. Pressing the Mac switch is a simulation; the real Mac keyboard check (⌘ glyph rendering on a real Mac) stays open.
5. Per variant, look at: key caps (sm and md, solid and outline, one, two and three keys); hint with label; badge; button with inline hint; the bar (separator between entries, active entry, muted label); the toggle with its three states (active, inactive, focus ring: press Tab on the page to see it). Check text legibility and that the focus ring is clearly visible in light and dark.
6. Picking a variant: compare A to D in both light and dark at 1280 and 360. Judge: does it fit a dense app UI, are keys readable at sm, is the bar distinct from the page, how does it feel next to a typical shadcn-style app (D). You may pick one, or a mix such as "B colors, A radius". Write the choice (and any mix) in the answer to the coordinator, as it decides stage 2.
7. The A contrast issue: in variant A, light scheme, look at the accent (coral) used for the active toggle, focus ring and accent marks against the cream surface. The README and the page table show 2.68:1, below the 3:1 minimum for non-text elements. Decide: (a) accept B instead, (b) keep A with a darker coral (stage 2 will pick the value), or (c) accept as is (not recommended). Check by eye whether the accent mark is hard to see in light mode, and that it is fine in dark (6.83:1).
8. Sanity: confirm the contrast tables printed on the page match the ones in `README.md`, and that no text mentions anything that looks like internal company data (should be generic: Search, New item, Save, Next).
9. Not testable here: screen reader announcement (stage 3, the hint is described through `aria-describedby`) and touch on a real phone (open the same file on a phone, or use device mode in the browser, for the 360 look).

Pass criteria: no console errors, the five scheme switches and three width switches work, all four variants visibly differ, and the owner picks a variant (or mix) and a decision for the A contrast.
