import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { createShortcutRegistry } from "../../../src/core";
import { ShortcutBar, ShortcutProvider } from "../../../src/react";
import { spyHintStorage } from "../../helpers/spy-hint-storage";

// No `tests/dom.ts`: this file runs with no `document` or `window`, the way a server does.
describe("ShortcutBar on the server (no DOM)", () => {
  test("the environment really has no document or window", () => {
    expect(typeof document).toBe("undefined");
    expect(typeof window).toBe("undefined");
  });

  test("renders nothing, even with labeled shortcuts and a stored bar mode (the server snapshot is empty)", () => {
    const spy = spyHintStorage({ initial: "bar" });
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      hintMode: { storage: spy.storage },
    });
    registry.register("mod+s", () => {}, { label: "Save" });
    const html = renderToString(
      <ShortcutProvider registry={registry}>
        <ShortcutBar label="Quick keys" />
      </ShortcutProvider>,
    );
    expect(html).toBe("");
    expect(spy.calls.get).toBe(0);
    registry.dispose();
  });

  test("renders nothing with a stored inline mode, and with no provider at all", () => {
    const spy = spyHintStorage({ initial: "inline" });
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      hintMode: { storage: spy.storage },
    });
    expect(
      renderToString(
        <ShortcutProvider registry={registry}>
          <ShortcutBar />
        </ShortcutProvider>,
      ),
    ).toBe("");
    registry.dispose();
    expect(renderToString(<ShortcutBar />)).toBe("");
  });

  test("importing and rendering reads no document, window or storage", () => {
    const entry = new URL("../../../src/react/index.ts", import.meta.url).href;
    const script = `
      for (const name of ["document", "window", "localStorage", "navigator"]) {
        Object.defineProperty(globalThis, name, { get() { throw new Error(name + " read"); }, configurable: true });
      }
      const { createElement } = await import("react");
      const { renderToString } = await import("react-dom/server");
      const { ShortcutBar } = await import(${JSON.stringify(entry)});
      console.log(JSON.stringify(renderToString(createElement(ShortcutBar, { label: "Keys", position: "static", layout: "stacked" }))));
    `;
    const result = Bun.spawnSync([process.execPath, "-e", script], { cwd: process.cwd() });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    expect(result.stdout.toString().trim()).toBe('""');
  });
});
