import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../dom";
import { act, cleanup, render } from "@testing-library/react";
import { StrictMode, useState } from "react";
import type { ReactNode } from "react";
import { createShortcutRegistry } from "../../src/core";
import type { HintMode, ShortcutRegistry } from "../../src/core";
import { ShortcutProvider } from "../../src/react";
import type { UseHintModeResult } from "../../src/react";
import { HintModeProbe } from "../helpers/hint-mode-probe";
import { resetListenerState } from "../helpers/listener-state";
import { HINT_KEY, spyHintStorage } from "../helpers/spy-hint-storage";
import { disposeTracked } from "../helpers/track-registry";
import type { SpyHintStorageOptions } from "../helpers/types/spy-hint-storage";

beforeAll(setupDom);
afterAll(cleanupDom);
beforeEach(resetListenerState);
afterEach(() => {
  cleanup();
  disposeTracked();
  resetListenerState();
});

const created: ShortcutRegistry[] = [];

function makeWith(options: SpyHintStorageOptions = {}, extra: { defaultMode?: HintMode } = {}) {
  const spy = spyHintStorage(options);
  const registry = createShortcutRegistry({
    platform: "other",
    warnings: false,
    hintMode: { storage: spy.storage, ...extra },
  });
  created.push(registry);
  return { registry, ...spy };
}

afterEach(() => {
  for (const registry of created.splice(0)) registry.dispose();
});

function under(registry: ShortcutRegistry, children: ReactNode) {
  return <ShortcutProvider registry={registry}>{children}</ShortcutProvider>;
}

function text(container: HTMLElement): string {
  return container.querySelector("output")?.textContent ?? "";
}

describe("useHintMode: reading the mode", () => {
  test("shows the default mode (bar) when storage is empty", () => {
    const { registry, calls } = makeWith();
    const { container } = render(under(registry, <HintModeProbe />));
    expect(text(container)).toBe("bar");
    expect(calls.get).toBe(1);
  });

  test("shows the stored mode after mount (the effect reads storage)", () => {
    const { registry } = makeWith({ initial: "inline" });
    const modes: string[] = [];
    const { container } = render(
      under(registry, <HintModeProbe onResult={(r) => modes.push(r[0])} />),
    );
    expect(text(container)).toBe("inline");
    expect(modes[0]).toBe("bar");
    expect(modes.at(-1)).toBe("inline");
  });

  test("a stored garbage value is ignored", () => {
    const { registry } = makeWith({ initial: "garbage" });
    const { container } = render(under(registry, <HintModeProbe />));
    expect(text(container)).toBe("bar");
  });

  test("a storage whose get throws leaves the default, and setMode works in memory", () => {
    const { registry } = makeWith({ throwGet: true, throwSet: true });
    let result: UseHintModeResult | undefined;
    const { container } = render(under(registry, <HintModeProbe onResult={(r) => (result = r)} />));
    expect(text(container)).toBe("bar");
    act(() => result?.[1]("inline"));
    expect(text(container)).toBe("inline");
  });

  test("custom defaultMode is the first mode, and storage still wins after mount", () => {
    const empty = makeWith({}, { defaultMode: "disabled" });
    const first = render(under(empty.registry, <HintModeProbe />));
    expect(text(first.container)).toBe("disabled");
    first.unmount();
    const stored = makeWith({ initial: "inline" }, { defaultMode: "disabled" });
    const second = render(under(stored.registry, <HintModeProbe />));
    expect(text(second.container)).toBe("inline");
  });

  test("a custom storageKey is the one that is read and written", () => {
    const spy = spyHintStorage();
    spy.data.set("demo:mode", "inline");
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      hintMode: { storage: spy.storage, storageKey: "demo:mode" },
    });
    created.push(registry);
    let result: UseHintModeResult | undefined;
    const { container } = render(under(registry, <HintModeProbe onResult={(r) => (result = r)} />));
    expect(text(container)).toBe("inline");
    act(() => result?.[1]("disabled"));
    expect(spy.data.get("demo:mode")).toBe("disabled");
    expect(spy.data.has(HINT_KEY)).toBe(false);
  });
});

describe("useHintMode: setMode", () => {
  test("persists the mode and re-renders", () => {
    const { registry, data } = makeWith();
    let result: UseHintModeResult | undefined;
    const { container } = render(under(registry, <HintModeProbe onResult={(r) => (result = r)} />));
    act(() => result?.[1]("disabled"));
    expect(text(container)).toBe("disabled");
    expect(data.get(HINT_KEY)).toBe("disabled");
    expect(registry.hintMode.getMode()).toBe("disabled");
  });

  test("an invalid mode throws a TypeError and keeps the current mode", () => {
    const { registry } = makeWith();
    let result: UseHintModeResult | undefined;
    const { container } = render(under(registry, <HintModeProbe onResult={(r) => (result = r)} />));
    expect(() => result?.[1]("zzz" as HintMode)).toThrow(TypeError);
    expect(text(container)).toBe("bar");
  });

  test("setMode before the effect ran is not overwritten by the stored value", () => {
    const { registry } = makeWith({ initial: "inline" });
    registry.hintMode.setMode("disabled");
    const { container } = render(under(registry, <HintModeProbe />));
    expect(text(container)).toBe("disabled");
  });

  test("two components read and change the same mode in sync", () => {
    const { registry } = makeWith();
    let first: UseHintModeResult | undefined;
    const { container } = render(
      under(
        registry,
        <>
          <HintModeProbe onResult={(r) => (first = r)} />
          <HintModeProbe />
        </>,
      ),
    );
    act(() => first?.[1]("inline"));
    expect([...container.querySelectorAll("output")].map((node) => node.textContent)).toEqual([
      "inline",
      "inline",
    ]);
  });

  test("the store hydrates once even with several components", () => {
    const { registry, calls } = makeWith({ initial: "inline" });
    render(
      under(
        registry,
        <>
          <HintModeProbe />
          <HintModeProbe />
          <HintModeProbe />
        </>,
      ),
    );
    expect(calls.get).toBe(1);
  });

  test("in StrictMode the stored value shows and storage is read once", () => {
    const { registry, calls } = makeWith({ initial: "inline" });
    const { container } = render(<StrictMode>{under(registry, <HintModeProbe />)}</StrictMode>);
    expect(text(container)).toBe("inline");
    expect(calls.get).toBe(1);
  });

  test("a mode set by hint-mode changes does not notify shortcut subscribers", () => {
    const { registry } = makeWith();
    let notified = 0;
    const stop = registry.subscribe(() => (notified += 1));
    render(under(registry, <HintModeProbe />));
    act(() => registry.hintMode.setMode("inline"));
    stop();
    expect(notified).toBe(0);
  });
});

describe("useHintMode: tuple and registries", () => {
  test("the tuple and setMode keep their identity across unrelated re-renders", () => {
    const { registry } = makeWith();
    const seen: UseHintModeResult[] = [];
    function Parent() {
      const [count, setCount] = useState(0);
      return (
        <>
          <button onClick={() => setCount(count + 1)}>{count}</button>
          <HintModeProbe onResult={(r) => seen.push(r)} />
        </>
      );
    }
    const { container } = render(under(registry, <Parent />));
    for (let i = 0; i < 3; i += 1) {
      act(() => {
        container.querySelector("button")?.click();
      });
    }
    expect(seen.length).toBeGreaterThanOrEqual(4);
    expect(new Set(seen).size).toBe(1);
    expect(new Set(seen.map((r) => r[1])).size).toBe(1);
  });

  test("the tuple changes when the mode changes, setMode does not", () => {
    const { registry } = makeWith();
    const seen: UseHintModeResult[] = [];
    render(under(registry, <HintModeProbe onResult={(r) => seen.push(r)} />));
    act(() => seen[0]?.[1]("inline"));
    const last = seen.at(-1);
    expect(last).not.toBe(seen[0]);
    expect(last?.[0]).toBe("inline");
    expect(last?.[1]).toBe(seen[0]?.[1]);
  });

  test("swapping the registry swaps the mode, both ways, and hydrates the new store", () => {
    const a = makeWith({ initial: "inline" });
    const b = makeWith({ initial: "disabled" });
    const view = render(under(a.registry, <HintModeProbe />));
    expect(text(view.container)).toBe("inline");
    view.rerender(under(b.registry, <HintModeProbe />));
    expect(text(view.container)).toBe("disabled");
    view.rerender(under(a.registry, <HintModeProbe />));
    expect(text(view.container)).toBe("inline");
    expect(b.calls.get).toBe(1);
    expect(a.calls.get).toBe(1);
  });

  test("changing one registry's mode does not change another's", () => {
    const a = makeWith();
    const b = makeWith();
    const { container } = render(
      <>
        {under(a.registry, <HintModeProbe />)}
        {under(b.registry, <HintModeProbe />)}
      </>,
    );
    act(() => a.registry.hintMode.setMode("inline"));
    expect([...container.querySelectorAll("output")].map((node) => node.textContent)).toEqual([
      "inline",
      "bar",
    ]);
  });

  test("an unmounted component no longer re-renders", () => {
    const { registry } = makeWith();
    let renders = 0;
    const view = render(under(registry, <HintModeProbe onResult={() => (renders += 1)} />));
    view.unmount();
    const before = renders;
    registry.hintMode.setMode("inline");
    expect(renders).toBe(before);
  });
});
