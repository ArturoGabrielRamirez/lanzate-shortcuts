import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../dom";
import { act, cleanup, render } from "@testing-library/react";
import { StrictMode, useState } from "react";
import type { ReactNode } from "react";
import { getDefaultShortcutRegistry } from "../../src/core";
import type { ShortcutEntry, ShortcutRegistry } from "../../src/core";
import { ShortcutProvider, useShortcuts } from "../../src/react";
import { noop } from "../helpers/make-registry";
import { resetListenerState } from "../helpers/listener-state";
import { Shortcut } from "../helpers/shortcut-probes";
import { ShortcutsProbe } from "../helpers/shortcuts-probe";
import { disposeTracked, makeTracked } from "../helpers/track-registry";

beforeAll(setupDom);
afterAll(cleanupDom);
beforeEach(resetListenerState);
afterEach(() => {
  cleanup();
  disposeTracked();
  resetListenerState();
});

function under(registry: ShortcutRegistry, children: ReactNode) {
  return <ShortcutProvider registry={registry}>{children}</ShortcutProvider>;
}

function text(container: HTMLElement): string {
  return container.querySelector("output")?.textContent ?? "";
}

describe("useShortcuts: stable snapshots", () => {
  test("keeps the same array across unrelated re-renders", () => {
    const registry = makeTracked();
    registry.register("a", noop);
    const seen: (readonly ShortcutEntry[])[] = [];
    function Parent() {
      const [count, setCount] = useState(0);
      return (
        <>
          <button onClick={() => setCount(count + 1)}>{count}</button>
          <ShortcutsProbe onSnapshot={(list) => seen.push(list)} />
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
  });

  test("a registry change gives a new array and later renders keep that one", () => {
    const registry = makeTracked();
    const seen: (readonly ShortcutEntry[])[] = [];
    render(under(registry, <ShortcutsProbe onSnapshot={(list) => seen.push(list)} />));
    act(() => {
      registry.register("a", noop);
    });
    expect(new Set(seen).size).toBe(2);
    expect(seen.at(-1)).toBe(registry.getActiveShortcuts());
  });

  test("switching activeOnly at runtime renders both lists without a loop", () => {
    const registry = makeTracked();
    registry.register("a", noop);
    registry.register("b", noop, { enabled: false });
    let renders = 0;
    function Switch() {
      const [activeOnly, setActiveOnly] = useState(true);
      renders += 1;
      return (
        <>
          <button onClick={() => setActiveOnly(!activeOnly)}>toggle</button>
          <ShortcutsProbe options={{ activeOnly }} />
        </>
      );
    }
    const { container } = render(under(registry, <Switch />));
    expect(text(container)).toBe("a");
    for (let i = 0; i < 4; i += 1) {
      act(() => {
        container.querySelector("button")?.click();
      });
      expect(text(container)).toBe(i % 2 === 0 ? "a,b" : "a");
    }
    expect(renders).toBeLessThan(20);
  });
});

describe("useShortcuts: registries, provider and StrictMode", () => {
  test("swapping the registry swaps the list", () => {
    const a = makeTracked();
    const b = makeTracked();
    a.register("a", noop);
    b.register("b", noop);
    const view = render(under(a, <ShortcutsProbe />));
    expect(text(view.container)).toBe("a");
    view.rerender(under(b, <ShortcutsProbe />));
    expect(text(view.container)).toBe("b");
    act(() => {
      a.register("x", noop);
    });
    expect(text(view.container)).toBe("b");
  });

  test("with no provider it reads the default registry", () => {
    const registry = getDefaultShortcutRegistry();
    const { container } = render(<ShortcutsProbe />);
    expect(text(container)).toBe("");
    let handle = { unregister: () => {} };
    act(() => {
      handle = registry.register("f9", noop);
    });
    expect(text(container)).toBe("f9");
    act(() => handle.unregister());
    expect(text(container)).toBe("");
  });

  test("in StrictMode useShortcut and useShortcuts agree and nothing loops", () => {
    const registry = makeTracked();
    let renders = 0;
    function Both() {
      renders += 1;
      const list = useShortcuts();
      return <output>{list.map((entry) => entry.keys).join(",")}</output>;
    }
    const { container } = render(
      <StrictMode>
        {under(
          registry,
          <>
            <Shortcut keys="k" />
            <Both />
          </>,
        )}
      </StrictMode>,
    );
    expect(registry.getShortcuts()).toHaveLength(1);
    expect(text(container)).toBe("k");
    expect(renders).toBeLessThan(10);
  });
});
