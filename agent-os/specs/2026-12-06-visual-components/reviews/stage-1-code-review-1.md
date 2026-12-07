# Stage 1 code review, round 1

Verdict: DONE (no blocking or important findings; 4 minor remarks for later stages).

Checked: `bun test` (754 pass, 9 skip, 0 fail), `bun run typecheck`, `bun run lint`, `bun run format:check` all green.
`git status` shows nothing under `src/`, `package.json` or `dist`; `package.json` `files` does not list `design`.
`eslint.config.js` ignores `design/**`; `.prettierignore` lists `design`.

## Checks
- Privacy: no network URLs, no external fonts, no Lanzate names, routes, prices or data in `design/`. Demo text is invented (Search, New item, Save, Next). Values follow the requirements look reference only. OK.
- Offline: `index.html` links only local CSS and `compare.js`; no `@import`, `url()` or CDN. OK.
- Variable names: every variant defines the full spec 3.3 set (checked A in full, counts for B to D similar); `--ls-bar-separator` carries its quotes; oklch strings kept literal. OK.
- Color scheme: `[data-variant]` light default; dark under `:is(.dark, [data-ls-color-scheme="dark"])`; `auto` only inside `@media (prefers-color-scheme: dark)`; light block restored. No bare media block (the only 4 `prefers-color-scheme` hits are the auto-scoped one). `compare.js` removes the attribute for "none" and for the `.dark` class mode. OK.
- Class and slot names match spec 3.4 (`ls-keys__sep`, `ls-bar__entry-label`, `data-slot` values, `data-active`, `data-option`). OK.
- Contrast: recomputed A with an independent oklch to sRGB script. Key on cap 13.88, key on surface 15.68, accent on surface 2.68, active toggle 5.84, focus 4.59, dark key 12.64, dark surface 15.66, dark accent 6.83: all match the README exactly. Muted on bar gives 6.85 flat vs 6.77 claimed, consistent with the stated alpha compositing over the surface. Plausible.
- `tasks.md`: all stage 1 boxes verified.

## Remarks (minor, not blocking)
1. Block order in the variant CSS is `.dark/attribute dark`, then `auto`, then `light`; spec 3.3 says `auto`, `.dark`, `dark`, `light`. No visible effect here (same values, same specificity), but stage 2's generator must follow the spec order and its test must assert it.
2. No variant styles `.ls-hint__label`, `.ls-badge--sm`, `.ls-bar--sm` or `.ls-toggle--sm`, so "label and keys" text and "badge sm" look like the md/default. Stage 3 and 4 CSS must write these rules; the comparison page does not show them.
3. The page sets `data-variant="a"` on sections while the hint's own public `data-variant` is `solid` or `outline`. No clash today (different values, page selectors are scoped), but do not copy `[data-variant="a"]` scoping into `src/styles` as is; the README already says to drop the prefix.
4. Variant A light accent is 2.68:1 (below 3:1); the README states it. Stage 2 owner pick must handle it (darker coral or pick B). Not a stage 1 defect.

No screen was opened in a browser by this review (no browser available); the "no console error" and "visually distinct" criteria remain for the owner manual check.
