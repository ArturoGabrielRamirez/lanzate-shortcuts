import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { createShortcutRegistry } from "../../../src/core";
import { ShortcutModeCycle, ShortcutModeSelect, ShortcutProvider } from "../../../src/react";
import { spyHintStorage } from "../../helpers/spy-hint-storage";

// No `tests/dom.ts`: this file runs with no `document` or `window`, the way a server does.
describe("ShortcutModeCycle and ShortcutModeSelect on the server (no DOM)", () => {
  test("the environment really has no document or window", () => {
    expect(typeof document).toBe("undefined");
    expect(typeof window).toBe("undefined");
  });

  test("render with the default mode, even when another mode is stored, and read no storage", () => {
    const spy = spyHintStorage({ initial: "disabled" });
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      hintMode: { storage: spy.storage },
    });
    const html = renderToString(
      <ShortcutProvider registry={registry}>
        <ShortcutModeCycle labels={{ bar: "Bar" }} />
        <ShortcutModeSelect aria-label="Hint mode" />
      </ShortcutProvider>,
    );
    expect(html).toContain('data-slot="mode-cycle"');
    expect(html).toContain('type="button"');
    expect(html).toContain('data-slot="mode-select"');
    expect(html.match(/data-active-mode="bar"/g)).toHaveLength(2);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('data-icon="bar"');
    expect(html.match(/<option/g)).toHaveLength(3);
    expect(spy.calls.get).toBe(0);
    registry.dispose();
  });

  test("render without a provider, and render nothing for an empty modes list", () => {
    expect(renderToString(<ShortcutModeCycle />)).toContain('data-active-mode="bar"');
    expect(renderToString(<ShortcutModeSelect />)).toContain('data-active-mode="bar"');
    expect(renderToString(<ShortcutModeCycle modes={[]} />)).toBe("");
    expect(renderToString(<ShortcutModeSelect modes={[]} />)).toBe("");
  });

  test("importing and rendering reads no document, window or storage", () => {
    const entry = new URL("../../../src/react/index.ts", import.meta.url).href;
    const script = `
      for (const name of ["document", "window", "localStorage", "navigator"]) {
        Object.defineProperty(globalThis, name, { get() { throw new Error(name + " read"); }, configurable: true });
      }
      const { createElement } = await import("react");
      const { renderToString } = await import("react-dom/server");
      const { ShortcutModeCycle, ShortcutModeSelect } = await import(${JSON.stringify(entry)});
      const cycle = renderToString(createElement(ShortcutModeCycle, { size: "sm", labels: { bar: "Bar" } }));
      const select = renderToString(createElement(ShortcutModeSelect, { labels: { bar: "Bar" } }));
      console.log(JSON.stringify({ cycle, select }));
    `;
    const result = Bun.spawnSync([process.execPath, "-e", script], { cwd: process.cwd() });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    const { cycle, select } = JSON.parse(result.stdout.toString().trim()) as {
      cycle: string;
      select: string;
    };
    expect(cycle).toContain('data-slot="mode-cycle"');
    expect(cycle).toContain("ls-cycle--sm");
    expect(cycle).toContain("Bar");
    expect(select).toContain('data-slot="mode-select"');
    expect(select).toContain(">Bar</option>");
  });
});
