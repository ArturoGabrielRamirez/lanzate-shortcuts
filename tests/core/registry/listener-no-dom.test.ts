import { describe, expect, test } from "bun:test";
import { createShortcutRegistry, getDefaultShortcutRegistry } from "../../../src/core";

// No `tests/dom.ts` here: this file runs with no `document`, the way the library does on a server.
const LISTENER_KEY = Symbol.for("lanzate-shortcuts/listener/v1");
const noop = () => {};

describe("shared listener without a document (SSR)", () => {
  test("the test environment really has no document", () => {
    expect(typeof document).toBe("undefined");
  });

  test("importing the registry code reads no document and creates no listener state", () => {
    const entry = new URL("../../../src/core/index.ts", import.meta.url).href;
    const script = `
      Object.defineProperty(globalThis, "document", { get() { throw new Error("document read"); } });
      await import(${JSON.stringify(entry)});
      console.log(JSON.stringify({ state: typeof globalThis[Symbol.for("lanzate-shortcuts/listener/v1")] }));
    `;
    const result = Bun.spawnSync([process.execPath, "-e", script]);
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout.toString().trim())).toEqual({ state: "undefined" });
  });

  test("registering, unregistering and disposing do not throw and add no listener", () => {
    const registry = createShortcutRegistry({ platform: "other", warnings: false });
    expect(() => {
      const handle = registry.register("a", noop);
      registry.register("b", noop);
      handle.unregister();
      registry.dispose();
    }).not.toThrow();
  });

  test("the default registry registers and unregisters without a document", () => {
    const registry = getDefaultShortcutRegistry();
    const handle = registry.register("a", noop);
    expect(registry.getShortcuts()).toHaveLength(1);
    expect(() => handle.unregister()).not.toThrow();
    expect(registry.getShortcuts()).toHaveLength(0);
  });

  test("a registry adds one dispatcher while it has shortcuts and takes it back when empty", () => {
    // Other files in the same bun process may have left dispatchers behind, so compare sizes, not absolute counts.
    const size = () =>
      (globalThis as unknown as Record<symbol, { dispatchers: Set<unknown> } | undefined>)[
        LISTENER_KEY
      ]?.dispatchers.size ?? 0;
    const before = size();
    const registry = createShortcutRegistry({ platform: "other", warnings: false });
    registry.register("a", noop);
    expect(size()).toBe(before + 1);
    registry.dispose();
    expect(size()).toBe(before);
  });
});
