import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { getDefaultShortcutRegistry } from "../../src/core";
import type { ShortcutRegistry } from "../../src/core";
import { ShortcutProvider, useShortcutRegistry } from "../../src/react";
import { make } from "../helpers/make-registry";

// No `tests/dom.ts` here: this file runs with no `document` or `window`, the way the library does on a server.
describe("ShortcutProvider on the server (no DOM)", () => {
  test("the test environment really has no document or window", () => {
    expect(typeof document).toBe("undefined");
    expect(typeof window).toBe("undefined");
  });

  test("importing and rendering read no document or window", () => {
    const entry = new URL("../../src/react/index.ts", import.meta.url).href;
    const script = `
      for (const name of ["document", "window"]) {
        Object.defineProperty(globalThis, name, { get() { throw new Error(name + " read"); } });
      }
      const { createElement } = await import("react");
      const { renderToString } = await import("react-dom/server");
      const { ShortcutProvider, useShortcutRegistry } = await import(${JSON.stringify(entry)});
      const { createShortcutRegistry } = await import(${JSON.stringify(new URL("../../src/core/index.ts", import.meta.url).href)});
      const Probe = () => (useShortcutRegistry() ? createElement("b", null, "ok") : null);
      const registry = createShortcutRegistry({ platform: "other", warnings: false });
      console.log(renderToString(createElement(Probe)));
      console.log(renderToString(createElement(ShortcutProvider, { registry }, createElement(Probe))));
    `;
    const result = Bun.spawnSync([process.execPath, "-e", script], { cwd: process.cwd() });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    expect(result.stdout.toString().trim().split("\n")).toEqual(["<b>ok</b>", "<b>ok</b>"]);
  });

  test("a provider with a registry prop gives that registry on the server", () => {
    const registry = make();
    let seen: ShortcutRegistry | undefined;
    function Probe() {
      seen = useShortcutRegistry();
      return null;
    }
    renderToString(
      <ShortcutProvider registry={registry}>
        <Probe />
      </ShortcutProvider>,
    );
    expect(seen).toBe(registry);
  });

  test("with no provider the default registry is used on the server", () => {
    let seen: ShortcutRegistry | undefined;
    function Probe() {
      seen = useShortcutRegistry();
      return null;
    }
    renderToString(<Probe />);
    expect(seen).toBe(getDefaultShortcutRegistry());
  });

  test("the output is the same with and without the provider and adds no element", () => {
    const content = (
      <main>
        <span>demo</span>
      </main>
    );
    const bare = renderToString(content);
    const wrapped = renderToString(
      <ShortcutProvider registry={make()}>{content}</ShortcutProvider>,
    );
    expect(wrapped).toBe(bare);
    expect(wrapped).toBe("<main><span>demo</span></main>");
  });

  test("text children render as plain text", () => {
    expect(renderToString(<ShortcutProvider registry={make()}>just text</ShortcutProvider>)).toBe(
      "just text",
    );
  });
});
