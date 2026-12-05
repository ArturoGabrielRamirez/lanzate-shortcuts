import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { createMemoryStorage, createShortcutRegistry } from "../../src/core";
import type { ShortcutEntry } from "../../src/core";
import { ShortcutProvider, useHintMode, usePlatform, useShortcuts } from "../../src/react";
import { HINT_KEY, spyHintStorage } from "../helpers/spy-hint-storage";

// No `tests/dom.ts` here: this file runs with no `document` or `window`, the way the library does on a server.
function Mode() {
  const [mode] = useHintMode();
  return <i>{mode}</i>;
}

function Platform() {
  const platform = usePlatform();
  return <i>{platform === "mac" ? "Cmd" : "Ctrl"}</i>;
}

function Count({ onSnapshot }: { onSnapshot?: (list: readonly ShortcutEntry[]) => void }) {
  const list = useShortcuts({ activeOnly: false });
  onSnapshot?.(list);
  return <i>{list.length}</i>;
}

describe("useShortcuts, useHintMode and usePlatform on the server (no DOM)", () => {
  test("the test environment really has no document or window", () => {
    expect(typeof document).toBe("undefined");
    expect(typeof window).toBe("undefined");
  });

  test("renderToString prints the default bar even when storage holds inline", () => {
    const spy = spyHintStorage({ initial: "inline" });
    const registry = createShortcutRegistry({
      platform: "other",
      hintMode: { storage: spy.storage },
    });
    expect(
      renderToString(
        <ShortcutProvider registry={registry}>
          <Mode />
        </ShortcutProvider>,
      ),
    ).toBe("<i>bar</i>");
    expect(spy.calls.get).toBe(0);
    expect(registry.hintMode.getMode()).toBe("bar");
    registry.dispose();
  });

  test("renderToString prints a custom defaultMode, never the stored one", () => {
    const storage = createMemoryStorage();
    storage.set(HINT_KEY, "inline");
    const registry = createShortcutRegistry({
      platform: "other",
      hintMode: { storage, defaultMode: "disabled" },
    });
    expect(
      renderToString(
        <ShortcutProvider registry={registry}>
          <Mode />
        </ShortcutProvider>,
      ),
    ).toBe("<i>disabled</i>");
    registry.dispose();
  });

  test("renderToString never calls storage.set either", () => {
    const spy = spyHintStorage();
    const registry = createShortcutRegistry({
      platform: "other",
      hintMode: { storage: spy.storage },
    });
    renderToString(
      <ShortcutProvider registry={registry}>
        <Mode />
      </ShortcutProvider>,
    );
    expect(spy.calls).toEqual({ get: 0, set: 0 });
    registry.dispose();
  });

  test("renderToString prints other for a registry whose platform is mac", () => {
    const registry = createShortcutRegistry({ platform: "mac", warnings: false });
    expect(
      renderToString(
        <ShortcutProvider registry={registry}>
          <Platform />
        </ShortcutProvider>,
      ),
    ).toBe("<i>Ctrl</i>");
    expect(registry.getPlatform()).toBe("mac");
    registry.dispose();
  });

  test("renderToString prints an empty listing even when the registry holds shortcuts", () => {
    const registry = createShortcutRegistry({ platform: "other", warnings: false });
    registry.register("a", () => {});
    registry.register("b", () => {});
    expect(
      renderToString(
        <ShortcutProvider registry={registry}>
          <Count />
        </ShortcutProvider>,
      ),
    ).toBe("<i>0</i>");
    registry.dispose();
  });

  test("the server snapshot of useShortcuts is one frozen empty array across renders", () => {
    const registry = createShortcutRegistry({ platform: "other", warnings: false });
    registry.register("a", () => {});
    const seen: (readonly ShortcutEntry[])[] = [];
    const ui = (
      <ShortcutProvider registry={registry}>
        <Count onSnapshot={(list) => seen.push(list)} />
      </ShortcutProvider>
    );
    renderToString(ui);
    renderToString(ui);
    expect(seen).toHaveLength(2);
    expect(seen[0]).toBe(seen[1] as readonly ShortcutEntry[]);
    expect(seen[0]).toHaveLength(0);
    expect(Object.isFrozen(seen[0])).toBe(true);
    registry.dispose();
  });

  test("the three hooks render with the default registry and no provider", () => {
    const html = renderToString(
      <>
        <Mode />
        <Platform />
        <Count />
      </>,
    );
    expect(html).toBe("<i>bar</i><i>Ctrl</i><i>0</i>");
  });

  test("importing and rendering the three hooks read no document or window", () => {
    const entry = new URL("../../src/react/index.ts", import.meta.url).href;
    const core = new URL("../../src/core/index.ts", import.meta.url).href;
    const script = `
      for (const name of ["document", "window", "localStorage"]) {
        Object.defineProperty(globalThis, name, { get() { throw new Error(name + " read"); } });
      }
      const { createElement } = await import("react");
      const { renderToString } = await import("react-dom/server");
      const { ShortcutProvider, useHintMode, usePlatform, useShortcuts } = await import(${JSON.stringify(entry)});
      const { createShortcutRegistry } = await import(${JSON.stringify(core)});
      const Probe = () => {
        const [mode] = useHintMode();
        const platform = usePlatform();
        const list = useShortcuts();
        return createElement("b", null, mode + "/" + platform + "/" + list.length);
      };
      const registry = createShortcutRegistry({ platform: "mac", warnings: false });
      console.log(renderToString(createElement(Probe)));
      console.log(renderToString(createElement(ShortcutProvider, { registry }, createElement(Probe))));
    `;
    const result = Bun.spawnSync([process.execPath, "-e", script], { cwd: process.cwd() });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    expect(result.stdout.toString().trim().split("\n")).toEqual([
      "<b>bar/other/0</b>",
      "<b>bar/other/0</b>",
    ]);
  });
});
