import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { createShortcutRegistry } from "../../../src/core";
import { ShortcutHint, ShortcutProvider } from "../../../src/react";

// No `tests/dom.ts`: this file runs with no `document` or `window`, the way a server does. Hydration is in
// `shortcut-hint-hydration.test.tsx`.
describe("ShortcutHint on the server (no DOM)", () => {
  test("the environment really has no document or window", () => {
    expect(typeof document).toBe("undefined");
    expect(typeof window).toBe("undefined");
  });

  test("prints Ctrl+K, even when the registry platform is mac", () => {
    const registry = createShortcutRegistry({ platform: "mac", warnings: false });
    const html = renderToString(
      <ShortcutProvider registry={registry}>
        <ShortcutHint keys="mod+k" />
      </ShortcutProvider>,
    );
    expect(html).toContain(">Ctrl<");
    expect(html).toContain(">K<");
    expect(html).toContain(
      '<span data-slot="separator" class="ls-keys__sep" aria-hidden="true">+</span>',
    );
    expect(html).not.toContain("⌘");
    registry.dispose();
  });

  test("renders with no provider", () => {
    const html = renderToString(
      <ShortcutHint keys="mod+k" label="Search" content="label-and-keys" />,
    );
    expect(html).toContain('data-slot="hint-label"');
    expect(html).toContain("Search");
    expect(html).toContain(">Ctrl<");
  });

  test("prints the data-* attributes and classes", () => {
    const html = renderToString(
      <ShortcutHint keys="mod+k" size="sm" variant="outline" hideBelow="touch" />,
    );
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-variant="outline"');
    expect(html).toContain('data-hide-below="touch"');
    expect(html).toContain("ls-hint ls-hint--sm ls-hint--outline");
  });

  test("invalid keys throw from renderToString", () => {
    expect(() => renderToString(<ShortcutHint keys="mod+" />)).toThrow();
  });

  test("importing and rendering reads no document, window or storage", () => {
    const entry = new URL("../../../src/react/index.ts", import.meta.url).href;
    const script = `
      for (const name of ["document", "window", "localStorage", "navigator"]) {
        Object.defineProperty(globalThis, name, { get() { throw new Error(name + " read"); }, configurable: true });
      }
      const { createElement } = await import("react");
      const { renderToString } = await import("react-dom/server");
      const { ShortcutHint } = await import(${JSON.stringify(entry)});
      console.log(renderToString(createElement(ShortcutHint, { keys: "mod+shift+k" })));
    `;
    const result = Bun.spawnSync([process.execPath, "-e", script], { cwd: process.cwd() });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    const html = result.stdout.toString();
    expect(html).toContain(">Ctrl<");
    expect(html).toContain(">Shift<");
  });
});
