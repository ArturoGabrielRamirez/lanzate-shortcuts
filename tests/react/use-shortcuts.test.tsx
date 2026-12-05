import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../dom";
import { act, cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import type { ShortcutEntry, ShortcutRegistry } from "../../src/core";
import { ShortcutProvider } from "../../src/react";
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

describe("useShortcuts: what it lists", () => {
  test("lists only the shortcuts that can fire by default (activeOnly true)", () => {
    const registry = makeTracked();
    registry.register("a", noop, { label: "Open" });
    registry.register("b", noop, { enabled: false });
    registry.register("c", noop, { scope: "unreached" });
    const { container } = render(under(registry, <ShortcutsProbe />));
    expect(text(container)).toBe("a");
  });

  test("activeOnly: false lists disabled and unreachable entries too", () => {
    const registry = makeTracked();
    registry.register("a", noop);
    registry.register("b", noop, { enabled: false });
    registry.register("c", noop, { scope: "unreached" });
    const { container } = render(
      under(registry, <ShortcutsProbe options={{ activeOnly: false }} />),
    );
    expect(text(container)).toBe("a,b,c");
  });

  test("an explicit activeOnly: undefined behaves as the default", () => {
    const registry = makeTracked();
    registry.register("a", noop);
    registry.register("b", noop, { enabled: false });
    const { container } = render(
      under(registry, <ShortcutsProbe options={{ activeOnly: undefined }} />),
    );
    expect(text(container)).toBe("a");
  });

  test("the snapshot is the registry's own array", () => {
    const registry = makeTracked();
    registry.register("a", noop);
    let seen: readonly ShortcutEntry[] = [];
    render(under(registry, <ShortcutsProbe onSnapshot={(list) => (seen = list)} />));
    expect(seen).toBe(registry.getActiveShortcuts());
    const all: { list: readonly ShortcutEntry[] } = { list: [] };
    render(
      under(
        registry,
        <ShortcutsProbe options={{ activeOnly: false }} onSnapshot={(list) => (all.list = list)} />,
      ),
    );
    expect(all.list).toBe(registry.getShortcuts());
  });

  test("an empty registry gives an empty list", () => {
    const registry = makeTracked();
    const { container } = render(under(registry, <ShortcutsProbe />));
    expect(text(container)).toBe("");
  });

  test("the same combination in two scopes lists only the higher scope until it is popped", () => {
    const registry = makeTracked();
    registry.register("k", noop, { scope: "page", label: "page" });
    registry.register("k", noop, { scope: "modal", label: "modal" });
    const labels = (list: readonly ShortcutEntry[]) => list.map((entry) => entry.label).join(",");
    let seen: readonly ShortcutEntry[] = [];
    const record = (list: readonly ShortcutEntry[]) => (seen = list);
    render(under(registry, <ShortcutsProbe onSnapshot={record} />));
    expect(labels(seen)).toBe("");
    let popPage = () => {};
    let popModal = () => {};
    act(() => {
      popPage = registry.pushScope("page");
    });
    expect(labels(seen)).toBe("page");
    act(() => {
      popModal = registry.pushScope("modal");
    });
    expect(labels(seen)).toBe("modal");
    act(() => popModal());
    expect(labels(seen)).toBe("page");
    act(() => popPage());
    expect(labels(seen)).toBe("");
  });
});

describe("useShortcuts: it follows the registry", () => {
  test("register and unregister update the list", () => {
    const registry = makeTracked();
    const { container } = render(under(registry, <ShortcutsProbe />));
    expect(text(container)).toBe("");
    let first = { unregister: () => {} };
    let second = { unregister: () => {} };
    act(() => {
      first = registry.register("a", noop);
    });
    expect(text(container)).toBe("a");
    act(() => {
      second = registry.register("b", noop);
    });
    // Active entries list the highest `order` (the latest registration) first.
    expect(text(container)).toBe("b,a");
    act(() => first.unregister());
    expect(text(container)).toBe("b");
    act(() => second.unregister());
    expect(text(container)).toBe("");
  });

  test("update({ enabled }) adds and removes the entry from the active list", () => {
    const registry = makeTracked();
    const handle = registry.register("a", noop);
    const { container } = render(under(registry, <ShortcutsProbe />));
    expect(text(container)).toBe("a");
    act(() => handle.update({ enabled: false }));
    expect(text(container)).toBe("");
    act(() => handle.update({ enabled: true }));
    expect(text(container)).toBe("a");
  });

  test("update({ label }) shows the new entry object", () => {
    const registry = makeTracked();
    const handle = registry.register("a", noop, { label: "Before" });
    let seen: readonly ShortcutEntry[] = [];
    render(under(registry, <ShortcutsProbe onSnapshot={(list) => (seen = list)} />));
    act(() => handle.update({ label: "After" }));
    expect(seen[0]?.label).toBe("After");
  });

  test("scope push, pop and an exclusive scope change the active list", () => {
    const registry = makeTracked();
    registry.register("p", noop, { scope: "panel" });
    registry.register("m", noop, { scope: "modal" });
    registry.register("g", noop);
    const { container } = render(under(registry, <ShortcutsProbe />));
    expect(text(container)).toBe("g");
    let popPanel = () => {};
    let popModal = () => {};
    act(() => {
      popPanel = registry.pushScope("panel");
    });
    expect(text(container)).toBe("p,g");
    act(() => {
      popModal = registry.pushScope("modal", { exclusive: true });
    });
    expect(text(container)).toBe("m");
    act(() => popModal());
    expect(text(container)).toBe("p,g");
    act(() => popPanel());
    expect(text(container)).toBe("g");
  });

  test("a mounted useShortcut shows up and leaves when its component unmounts", () => {
    const registry = makeTracked();
    function Page({ show }: { show: boolean }) {
      return (
        <>
          <ShortcutsProbe />
          {show ? <Shortcut keys="k" /> : null}
        </>
      );
    }
    const view = render(under(registry, <Page show />));
    expect(text(view.container)).toBe("k");
    view.rerender(under(registry, <Page show={false} />));
    expect(text(view.container)).toBe("");
  });

  test("two components with the same options stay in sync", () => {
    const registry = makeTracked();
    const { container } = render(
      under(
        registry,
        <>
          <ShortcutsProbe />
          <ShortcutsProbe />
        </>,
      ),
    );
    act(() => {
      registry.register("a", noop);
    });
    const outputs = [...container.querySelectorAll("output")].map((node) => node.textContent);
    expect(outputs).toEqual(["a", "a"]);
  });

  test("the unmounted component is unsubscribed from the registry", () => {
    const registry = makeTracked();
    let renders = 0;
    const view = render(under(registry, <ShortcutsProbe onSnapshot={() => (renders += 1)} />));
    view.unmount();
    const before = renders;
    registry.register("a", noop);
    expect(renders).toBe(before);
  });
});
