import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { createShortcutRegistry } from "../../../src/core";
import { ShortcutBadge, ShortcutProvider, WithShortcut } from "../../../src/react";
import { spyHintStorage } from "../../helpers/spy-hint-storage";

// No `tests/dom.ts`: this file runs with no `document` or `window`, the way a server does. Hydration is in
// `with-shortcut-hydration.test.tsx`.
describe("WithShortcut on the server (no DOM)", () => {
  test("the environment really has no document or window", () => {
    expect(typeof document).toBe("undefined");
    expect(typeof window).toBe("undefined");
  });

  test("end: the server markup is exactly the child, even with a stored inline mode", () => {
    const spy = spyHintStorage({ initial: "inline" });
    const registry = createShortcutRegistry({
      platform: "mac",
      warnings: false,
      hintMode: { storage: spy.storage },
    });
    const html = renderToString(
      <ShortcutProvider registry={registry}>
        <WithShortcut keys="mod+k">
          <button type="button">Save</button>
        </WithShortcut>
      </ShortcutProvider>,
    );
    expect(html).toBe('<button type="button">Save</button>');
    expect(spy.calls.get).toBe(0);
    registry.dispose();
  });

  test("corner: the server markup is the inert wrapper and the child only", () => {
    const spy = spyHintStorage({ initial: "inline" });
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      hintMode: { storage: spy.storage },
    });
    const html = renderToString(
      <ShortcutProvider registry={registry}>
        <WithShortcut keys="mod+k" placement="top-end" wrapperClassName="mine">
          <button type="button">Save</button>
        </WithShortcut>
      </ShortcutProvider>,
    );
    expect(html).toBe(
      '<span data-slot="with-shortcut" data-placement="top-end" class="ls-with-shortcut mine"><button type="button">Save</button></span>',
    );
    registry.dispose();
  });

  test("renders with no provider", () => {
    const html = renderToString(
      <WithShortcut keys="mod+k">
        <button type="button">Save</button>
      </WithShortcut>,
    );
    expect(html).toBe('<button type="button">Save</button>');
  });

  test("invalid keys throw from renderToString", () => {
    expect(() =>
      renderToString(
        <WithShortcut keys="mod+">
          <button type="button">Save</button>
        </WithShortcut>,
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
      const { WithShortcut, ShortcutBadge } = await import(${JSON.stringify(entry)});
      const button = createElement("button", { type: "button" }, "Save");
      console.log(renderToString(createElement(WithShortcut, { keys: "mod+k" }, button)));
      console.log(renderToString(createElement(WithShortcut, { keys: "mod+k", placement: "bottom-end" }, button)));
      console.log(renderToString(createElement(ShortcutBadge, { keys: "mod+shift+k" })));
    `;
    const result = Bun.spawnSync([process.execPath, "-e", script], { cwd: process.cwd() });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    const lines = result.stdout.toString().trim().split("\n");
    expect(lines[0]).toBe('<button type="button">Save</button>');
    expect(lines[1]).toContain('data-slot="with-shortcut"');
    expect(lines[1]).not.toContain('data-slot="badge"');
    expect(lines[2]).toContain('aria-label="Ctrl + Shift + K"');
  });
});

describe("ShortcutBadge on the server (no DOM)", () => {
  test("prints Ctrl in the name and title even when the registry platform is mac", () => {
    const registry = createShortcutRegistry({ platform: "mac", warnings: false });
    const html = renderToString(
      <ShortcutProvider registry={registry}>
        <ShortcutBadge keys="mod+k" />
      </ShortcutProvider>,
    );
    expect(html).toContain('aria-label="Ctrl + K"');
    expect(html).toContain('title="Ctrl + K"');
    expect(html).toContain('role="img"');
    expect(html).not.toContain("⌘");
    registry.dispose();
  });

  test("a caller aria-label and title are printed as given", () => {
    const html = renderToString(<ShortcutBadge keys="mod+k" aria-label="Open" title="Hover" />);
    expect(html).toContain('aria-label="Open"');
    expect(html).toContain('title="Hover"');
  });

  test("invalid keys throw from renderToString", () => {
    expect(() => renderToString(<ShortcutBadge keys="mod+" />)).toThrow();
  });
});
