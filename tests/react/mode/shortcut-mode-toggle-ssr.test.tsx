import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { createShortcutRegistry } from "../../../src/core";
import { ShortcutModeToggle, ShortcutProvider } from "../../../src/react";
import { spyHintStorage } from "../../helpers/spy-hint-storage";

// No `tests/dom.ts`: this file runs with no `document` or `window`, the way a server does.
describe("ShortcutModeToggle on the server (no DOM)", () => {
  test("the environment really has no document or window", () => {
    expect(typeof document).toBe("undefined");
    expect(typeof window).toBe("undefined");
  });

  test("renders the control with the default mode active, even when another mode is stored", () => {
    const spy = spyHintStorage({ initial: "disabled" });
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      hintMode: { storage: spy.storage },
    });
    const html = renderToString(
      <ShortcutProvider registry={registry}>
        <ShortcutModeToggle aria-label="Hint mode" labels={{ bar: "Bar" }} />
      </ShortcutProvider>,
    );
    expect(html).toContain('data-slot="mode-toggle"');
    expect(html).toContain('data-active-mode="bar"');
    expect(html).toContain('role="group"');
    expect(html.match(/data-slot="mode-toggle-option"/g)).toHaveLength(3);
    expect(html.match(/data-active="true"/g)).toHaveLength(1);
    expect(html).toContain('aria-pressed="true"');
    expect(spy.calls.get).toBe(0);
    registry.dispose();
  });

  test("renders without a provider and renders nothing for an empty modes list", () => {
    expect(renderToString(<ShortcutModeToggle />)).toContain('data-active-mode="bar"');
    expect(renderToString(<ShortcutModeToggle modes={[]} />)).toBe("");
  });

  test("importing and rendering reads no document, window or storage", () => {
    const entry = new URL("../../../src/react/index.ts", import.meta.url).href;
    const script = `
      for (const name of ["document", "window", "localStorage", "navigator"]) {
        Object.defineProperty(globalThis, name, { get() { throw new Error(name + " read"); }, configurable: true });
      }
      const { createElement } = await import("react");
      const { renderToString } = await import("react-dom/server");
      const { ShortcutModeToggle } = await import(${JSON.stringify(entry)});
      console.log(JSON.stringify(renderToString(createElement(ShortcutModeToggle, { size: "sm", labels: { bar: "Bar" } }))));
    `;
    const result = Bun.spawnSync([process.execPath, "-e", script], { cwd: process.cwd() });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    const html = JSON.parse(result.stdout.toString().trim()) as string;
    expect(html).toContain('data-slot="mode-toggle"');
    expect(html).toContain("ls-toggle--sm");
    expect(html).toContain("Bar");
  });
});
