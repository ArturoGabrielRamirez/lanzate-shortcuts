# Stage 8 tests, round 1

Stage: React adapter, state hooks (`useShortcuts`, `useHintMode`, `usePlatform`) and docs. Branch `feature/react-state-hooks`.
Result: DONE. No bugs found in library code. Status set to `ready for manual QA`.

## Tests written

Hydration tests use `hydrateRoot(container, ui, { onRecoverableError })` through the helper `hydrateWithErrors`, and
assert the collected list. A `console.error` spy is not used (under Bun, React 19 reports hydration errors through
`reportError`, so a spy cannot see them).

| File | Tests | Cases |
|---|---|---|
| `tests/react/use-shortcuts.test.tsx` | 13 | default `activeOnly: true` lists only reachable and enabled entries; `activeOnly: false` lists disabled and unreachable too; `activeOnly: undefined` is the default; the snapshot is the registry's own array (`getActiveShortcuts` / `getShortcuts`); empty registry; the same combination in two scopes (higher scope wins, pop restores); register and unregister; `update({ enabled })` both ways; `update({ label })` gives the new entry; scope push, pop and exclusive scope; a mounted `useShortcut` appears and leaves on unmount; two components in sync; an unmounted component is unsubscribed |
| `tests/react/use-shortcuts-stability.test.tsx` | 6 | same array across unrelated re-renders; new array after a registry change; switching `activeOnly` at runtime without a loop; registry swap; default registry with no provider; StrictMode with `useShortcut` plus `useShortcuts` (no tearing, no loop) |
| `tests/react/use-hint-mode.test.tsx` | 18 | default `bar`; stored mode after mount (first render `bar`); garbage ignored; throwing storage works in memory; custom `defaultMode`; custom `storageKey` for read and write; `setMode` persists and re-renders; invalid mode throws `TypeError` and keeps the mode; `setMode` before the effect is not overwritten; two components in sync; one `get` with several components and in StrictMode; hint-mode changes do not notify registry subscribers; tuple and `setMode` stable across unrelated re-renders; tuple changes only with the mode; registry swap both ways (each store hydrated once); two registries independent; unmounted component no longer re-renders |
| `tests/react/use-platform.test.tsx` | 11 | `createRoot` (client-only) shows the real platform on the first render; explicit `platform` option (`mac`, `other` with a Mac navigator); Mac, Windows, iPhone and iPad navigator stubs; value equals `registry.getPlatform()`; default registry with no provider; StrictMode re-render; registry swap; two registries side by side; platform does not change with registry activity |
| `tests/react/state-hooks-ssr.test.tsx` (no DOM) | 9 | the environment has no `document` or `window`; `renderToString` prints `bar` with `inline` stored and never calls storage (`get` and `set` counts are 0); custom `defaultMode` printed; `Ctrl` for a `mac` registry; empty listing with registered shortcuts; the server snapshot of `useShortcuts` is one frozen empty array across renders; the three hooks with the default registry and no provider; subprocess with throwing `document`, `window` and `localStorage` getters |
| `tests/react/state-hooks-hydration.test.tsx` | 13 | collector proof: a deliberate text mismatch and a naive hook (client value read in the hydration render) both fill `errors`, and matching markup leaves it empty; `useHintMode`: server HTML `bar`, first render `bar`, no recoverable error, then `inline`, one `get`; nothing stored; garbage and throwing storage; several components with a StrictMode client and one read; custom `defaultMode`; `usePlatform`: Mac navigator stub gives `Ctrl` HTML, first value `other`, no error, then `⌘`; explicit `mac` option; Windows stays `Ctrl`; `useShortcuts`: empty server HTML, no error, then the real list; the three hooks together under StrictMode |

New helpers (types in `tests/helpers/types/`, one file per concept): `hydrate-with-errors.tsx`, `spy-hint-storage.ts`,
`stub-platform.ts`, `hint-mode-probe.tsx`, `platform-probe.tsx`, `shortcuts-probe.tsx`. They are used by two or more
files, or are the probe components the files share. No classes were added. Every file is under 300 lines (the largest
is `use-hint-mode.test.tsx`).

## Runs

- `bun test tests/react/<each new file>`: all green, no `act(...)` warnings (checked with a grep for "not wrapped").
- `bun test` three times in a row: 751 pass, 0 fail, 38 files each time (stage 7 had 681; the 70 new tests are the files above).
- `bun test --randomize --seed {1, 42, 1234, 99999, 7}`: 751 pass, 0 fail each; `tests/react` alone with seed 5: 147 pass.
- `bun run typecheck`: clean. `bun run lint`: clean. `bun run format:check`: clean (I ran `bun run format` once, it only
  rewrote the new test files; the working-copy diffs of README, spec and tasks are the ones the earlier stages left).
- `bun run build`: success. `bun run check:package`: publint "All good", attw node16 (CJS and ESM) and bundler green,
  node10 ignored as in earlier stages. `bun run test:dist` (7 pass). `dist` is in `.gitignore` (`git check-ignore dist`
  confirms) and does not show in `git status`; I left it in place.

## Findings

1. minor, `tests/react/state-hooks-hydration.test.tsx` (process note). I could not do a mutation check against the
   library (not allowed to touch library files), so "a broken hook cannot pass silently" is shown by the collector proof
   with a deliberately naive hook defined in the test, not by breaking the real hooks. The real hooks are covered by the
   same assertions (`html` of the server render, first render value, `errors` empty, final value). Proposal: if the owner
   wants a mutation proof, temporarily change `getServerPlatform` to return the registry's platform in a scratch copy.
2. minor, `tests/react/use-platform.test.tsx`. The Mac cases stub `navigator.platform` and `navigator.userAgentData` with
   `Object.defineProperty` (helper `stubNavigatorPlatform`). happy-dom allows it. On a real Bun without the DOM the same
   stub is not used (the SSR file passes `platform` explicitly), so no cross-test leak. No action needed.
3. minor, carried over from the code review: finding 4 (spec section 10 row for stage 8 still says `console.error` spy)
   and finding 5 (CRLF in working copies of `spec.md`, `tasks.md`, `test-writing.md`) are still open and are not mine.
   `tasks.md` has no CR now (`grep -c` gives 0).

No blocking or important findings.

## Manual check (for the owner)

Steps 1 to 3 of the `tasks.md` stage 8 manual check were run by me (commands pass; the README examples were verified by
the reviewer; the SSR `bar` output is covered by `state-hooks-ssr.test.tsx` and by a subprocess test). The browser
checks postponed from stages 2 and 3 are below. Do not start the dev server for this: use a scratch page (proposal at
the end). Run it in Chrome or Firefox, and repeat the Mac and AltGr items on the real machines named.

### Browser checks, step by step

Setup: open the scratch page (below) on a local server you already run, with DevTools open (Console and Application ->
Local Storage). The page prints the hint mode, platform and the active shortcuts, and has a text input.

A. Real `localStorage` (hint mode)
1. In the Console, run `localStorage.clear()` and reload. Expect the page to show mode `bar` first (the first paint), and
   still `bar` after load.
2. Run `localStorage.setItem("lanzate-shortcuts:hint-mode", "inline")` and reload. Expect `bar` for one frame, then
   `inline` (you may need to throttle the CPU to see the flash). Expect no red errors and no "Hydration failed" message.
3. Run `localStorage.setItem("lanzate-shortcuts:hint-mode", "garbage")` and reload. Expect `bar`.
4. Click "disabled" on the page (it calls `setMode("disabled")`). Expect the page to show `disabled` and
   `localStorage.getItem("lanzate-shortcuts:hint-mode")` to be `"disabled"`.
5. Reload. Expect `disabled` after load.

B. Blocked storage
1. In Chrome: Settings -> Privacy -> Site settings -> block cookies and site data for `localhost` (or open the page in a
   sandboxed iframe without `allow-same-origin`, for example `<iframe sandbox="allow-scripts" src="...">`).
2. Load the page and click "inline". Expect no error in the Console, the page shows `inline`, and nothing is written.
3. Reload. Expect `bar` again (the choice lived only in memory).

C. Mac keyboard (real Mac, Safari or Chrome)
1. Load the page. Expect the platform line to end as `mac` and the hint text to show `⌘K`.
2. Press `Cmd+K`. Expect the "Open search" counter to go up by one.
3. Press `Ctrl+K`. Expect nothing.
4. Windows or Linux: the platform line must end as `other`, the hint shows `Ctrl+K`, and `Ctrl+K` fires.

D. Non-US layouts, `?`
1. Set the OS layout to US. Press `?` (Shift+/). Expect the "Show help" counter to go up. Register `"shift+/"` (the page
   has a second row for it): expect it not to fire.
2. Repeat with AZERTY (French) and QWERTZ (German). Expect `?` to fire "Show help" on each, using the key combination the
   layout needs for that character.
3. Turn on the `matchBy: "code"` row: the shortcut now follows the key position (for example `KeyQ` on AZERTY is the key
   labeled `A`). Expect it to fire on the position, not on the printed letter.

E. IME
1. Switch to a Japanese or Chinese input method. Click the text input and start composing (for example type `k`, do not
   confirm). Expect no shortcut counter to change while composing, and the characters to appear in the input.
2. Confirm the composition, click outside the input and press `k`. Expect the `k` shortcut to fire again.

F. AltGr on Windows
1. Switch to a layout with AltGr (Spanish). Register `"@"` on the page (provided in the scratch page).
2. Press `AltGr+Q`, which types `@`. Expect the `@` counter to go up, once.

G. macOS Option+E
1. Row `"alt+e"` with `matchBy: "code"`: press `Option+E`. Expect it to fire.
2. Row `"alt+e"` with the default `matchBy`: press `Option+E`. Expect nothing (the key is a dead key and the produced
   character is not `e`).

H. Cases tests do not cover
1. Screen reader (VoiceOver or NVDA): hints and a help dialog do not exist yet (phase 3), so there is nothing to announce
   in this stage. Confirm only that the scratch page output element is read normally.
2. Mobile: open the scratch page on a phone. Expect `iPhone` or `iPad` user agents to show the platform as `mac` and `⌘K`.
   Android should show `other`. There is no hardware keyboard to test unless you connect one.
3. Three modes visual look: no hint components exist yet (phase 3), so only the mode text is checked here.

### Scratch demo page proposal (do not create inside the repo)

Put it outside the library, for example `C:\Users\user\scratch\shortcuts-stage8\` with a Vite React app that depends on
`lanzate-shortcuts` through `bun link` or a path (`"lanzate-shortcuts": "file:../../code/NextJS/lanzate-shortcuts"` after
`bun run build`). Sketch of `App.tsx` (invented labels only):

```tsx
import { createShortcutRegistry } from "lanzate-shortcuts";
import {
  ShortcutProvider, useHintMode, usePlatform, useShortcut, useShortcuts,
} from "lanzate-shortcuts/react";
import { useState } from "react";

const registry = createShortcutRegistry({ warnings: true });

function Row({ keys, label, matchBy }: { keys: string; label: string; matchBy?: "key" | "code" }) {
  const [count, setCount] = useState(0);
  useShortcut(keys, () => setCount((n) => n + 1), { label, matchBy });
  return <p>{label} ({keys}, {matchBy ?? "key"}): {count}</p>;
}

function Status() {
  const platform = usePlatform();
  const [mode, setMode] = useHintMode();
  const list = useShortcuts();
  return (
    <section>
      <p>platform: {platform} ({platform === "mac" ? "⌘K" : "Ctrl+K"})</p>
      <p>mode: {mode}</p>
      {(["bar", "inline", "disabled"] as const).map((m) => (
        <button key={m} onClick={() => setMode(m)}>{m}</button>
      ))}
      <p>active: {list.map((e) => e.keys).join(", ")}</p>
    </section>
  );
}

export function App() {
  return (
    <ShortcutProvider registry={registry}>
      <Status />
      <Row keys="mod+k" label="Open search" />
      <Row keys="?" label="Show help" />
      <Row keys="shift+/" label="Show help (shift+/)" />
      <Row keys="@" label="Insert at sign" />
      <Row keys="alt+e" label="Option E (code)" matchBy="code" />
      <Row keys="alt+e" label="Option E (key)" />
      <Row keys="q" label="Q by position" matchBy="code" />
      <input placeholder="type or compose here" />
    </ShortcutProvider>
  );
}
```

For the first-paint checks in A, also render the page once with `renderToString` (Vite SSR or `bun` script) and open the
HTML, or hydrate with `hydrateRoot` in `main.tsx`, so the hydration path is the one under test. Expect no
"Hydration failed" in the Console in any step above.
