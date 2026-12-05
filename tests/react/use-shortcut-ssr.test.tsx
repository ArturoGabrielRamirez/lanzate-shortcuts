import { beforeEach, describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { getDefaultShortcutRegistry } from "../../src/core";
import { ShortcutProvider, useShortcut, useShortcutScope } from "../../src/react";
import { getListenerState, resetListenerState } from "../helpers/listener-state";
import { disposeTracked, makeTracked } from "../helpers/track-registry";

// No `tests/dom.ts` here: this file runs with no `document` or `window`, the way the library does on a server.
beforeEach(() => {
  resetListenerState();
  disposeTracked();
});

function Page() {
  useShortcutScope("modal", { exclusive: true });
  useShortcut("mod+k", () => {}, { label: "Search" });
  return <main>demo</main>;
}

describe("useShortcut and useShortcutScope on the server (no DOM)", () => {
  test("the test environment really has no document or window", () => {
    expect(typeof document).toBe("undefined");
    expect(typeof window).toBe("undefined");
  });

  test("renderToString registers nothing and pushes no scope in a provided registry", () => {
    const registry = makeTracked();
    const html = renderToString(
      <ShortcutProvider registry={registry}>
        <Page />
      </ShortcutProvider>,
    );
    expect(html).toBe("<main>demo</main>");
    expect(registry.getShortcuts()).toEqual([]);
    expect(registry.getActiveScopes()).toEqual(["global"]);
  });

  test("renderToString with no provider leaves the default registry empty and no listener attached", () => {
    renderToString(<Page />);
    expect(getDefaultShortcutRegistry().getShortcuts()).toEqual([]);
    expect(getDefaultShortcutRegistry().getActiveScopes()).toEqual(["global"]);
    expect(getListenerState()?.dispatchers.size ?? 0).toBe(0);
  });

  test("the handler is never called while rendering", () => {
    let calls = 0;
    function Probe() {
      useShortcut("k", () => {
        calls += 1;
      });
      return null;
    }
    renderToString(<Probe />);
    expect(calls).toBe(0);
  });

  test("invalid keys do not throw during server rendering (they throw from the effect)", () => {
    function Bad() {
      useShortcut("mod+,", () => {});
      return <i>ok</i>;
    }
    expect(renderToString(<Bad />)).toBe("<i>ok</i>");
  });

  test("importing and rendering the hooks read no document or window", () => {
    const entry = new URL("../../src/react/index.ts", import.meta.url).href;
    const core = new URL("../../src/core/index.ts", import.meta.url).href;
    const script = `
      for (const name of ["document", "window"]) {
        Object.defineProperty(globalThis, name, { get() { throw new Error(name + " read"); } });
      }
      const { createElement } = await import("react");
      const { renderToString } = await import("react-dom/server");
      const { ShortcutProvider, useShortcut, useShortcutScope } = await import(${JSON.stringify(entry)});
      const { createShortcutRegistry } = await import(${JSON.stringify(core)});
      const Probe = () => {
        useShortcutScope("modal", { exclusive: true });
        useShortcut("mod+k", () => {});
        return createElement("b", null, "ok");
      };
      const registry = createShortcutRegistry({ platform: "other", warnings: false });
      console.log(renderToString(createElement(Probe)));
      console.log(renderToString(createElement(ShortcutProvider, { registry }, createElement(Probe))));
      console.log(registry.getShortcuts().length, registry.getActiveScopes().join(","));
    `;
    const result = Bun.spawnSync([process.execPath, "-e", script], { cwd: process.cwd() });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    expect(result.stdout.toString().trim().split("\n")).toEqual([
      "<b>ok</b>",
      "<b>ok</b>",
      "0 global",
    ]);
  });
});
