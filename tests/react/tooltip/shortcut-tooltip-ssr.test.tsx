import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { createShortcutRegistry } from "../../../src/core";
import { ShortcutProvider, ShortcutTooltip } from "../../../src/react";
import { spyHintStorage } from "../../helpers/spy-hint-storage";

// No `tests/dom.ts`: this file runs with no `document` or `window`, the way a server does.
describe("ShortcutTooltip on the server (no DOM)", () => {
  test("the environment really has no document or window", () => {
    expect(typeof document).toBe("undefined");
    expect(typeof window).toBe("undefined");
  });

  test("closed markup: wrapper, child, hidden bubble, wired ids, even with a stored inline mode", () => {
    const spy = spyHintStorage({ initial: "inline" });
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      hintMode: { storage: spy.storage },
    });
    const html = renderToString(
      <ShortcutProvider registry={registry}>
        <ShortcutTooltip label="Save file" keys="mod+s">
          <button type="button">Save</button>
        </ShortcutTooltip>
      </ShortcutProvider>,
    );
    const id = /aria-describedby="([^"]+)"/.exec(html)?.[1] ?? "";
    expect(id).not.toBe("");
    expect(html).toContain(`id="${id}"`);
    expect(html).toContain('data-state="closed"');
    expect(html).toContain('role="tooltip"');
    expect(html).toMatch(/<span[^>]*role="tooltip"[^>]*hidden=""/);
    expect(html).toContain('aria-keyshortcuts="Control+S"');
    expect(html).toContain("Save file");
    expect(html.startsWith('<span data-slot="tooltip"')).toBe(true);
    expect(spy.calls.get).toBe(0);
    registry.dispose();
  });

  test("renders with no provider, label only", () => {
    const html = renderToString(
      <ShortcutTooltip label="Save">
        <button type="button">Save</button>
      </ShortcutTooltip>,
    );
    expect(html).not.toContain("aria-keyshortcuts");
    expect(html).not.toContain("ls-tooltip__hint");
    expect(html).toContain('data-state="closed"');
  });

  test("invalid keys throw from renderToString", () => {
    expect(() =>
      renderToString(
        <ShortcutTooltip label="Save" keys="mod+">
          <button type="button">Save</button>
        </ShortcutTooltip>,
      ),
    ).toThrow();
  });

  test("importing and rendering reads no document, window or storage", () => {
    const entry = new URL("../../../src/react/index.ts", import.meta.url).href;
    const script = `
      for (const name of ["document", "window", "localStorage", "navigator"]) {
        Object.defineProperty(globalThis, name, { get() { throw new Error(name + " read"); }, configurable: true });
      }
      const { createElement } = await import("react");
      const { renderToString } = await import("react-dom/server");
      const { ShortcutTooltip } = await import(${JSON.stringify(entry)});
      const button = createElement("button", { type: "button" }, "Save");
      console.log(renderToString(createElement(ShortcutTooltip, { label: "Save", keys: "mod+s", delay: 300 }, button)));
    `;
    const result = Bun.spawnSync([process.execPath, "-e", script], { cwd: process.cwd() });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    const html = result.stdout.toString();
    expect(html).toContain('data-slot="tooltip"');
    expect(html).toContain('data-state="closed"');
    expect(html).toContain("hidden");
  });
});
