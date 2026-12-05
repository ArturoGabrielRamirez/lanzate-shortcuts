import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../dom";
import { act, cleanup, render } from "@testing-library/react";
import { StrictMode, useState } from "react";
import type { ReactNode } from "react";
import { getDefaultShortcutRegistry } from "../../src/core";
import type { ShortcutRegistry } from "../../src/core";
import { ShortcutProvider, useShortcut } from "../../src/react";
import { countNotifications } from "../helpers/count-notifications";
import { keydown } from "../helpers/keydown";
import { resetListenerState } from "../helpers/listener-state";
import { Shortcut } from "../helpers/shortcut-probes";
import { spyKeydown } from "../helpers/spy-keydown";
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

function pressK() {
  return keydown({ key: "k", code: "KeyK" });
}

describe("useShortcut: mount and unmount", () => {
  test("mounting registers one entry and a keydown runs the handler once", () => {
    const registry = makeTracked();
    let calls = 0;
    render(
      under(
        registry,
        <Shortcut
          keys="k"
          onPress={() => {
            calls += 1;
          }}
        />,
      ),
    );
    expect(registry.getShortcuts().map((entry) => entry.keys)).toEqual(["k"]);
    pressK();
    expect(calls).toBe(1);
  });

  test("the handler receives the event and the entry", () => {
    const registry = makeTracked();
    const seen: string[] = [];
    render(
      under(
        registry,
        <Shortcut
          keys="k"
          options={{ label: "Open" }}
          onPress={(event, entry) => {
            seen.push(`${event.key}:${entry.label ?? ""}`);
          }}
        />,
      ),
    );
    pressK();
    expect(seen).toEqual(["k:Open"]);
  });

  test("unmounting removes the entry and the keydown listener", () => {
    const registry = makeTracked();
    const spy = spyKeydown(document);
    let calls = 0;
    const view = render(
      under(
        registry,
        <Shortcut
          keys="k"
          onPress={() => {
            calls += 1;
          }}
        />,
      ),
    );
    expect(spy.adds() - spy.removes()).toBe(1);
    view.unmount();
    expect(registry.getShortcuts()).toEqual([]);
    expect(spy.adds() - spy.removes()).toBe(0);
    pressK();
    expect(calls).toBe(0);
    spy.restore();
  });

  test("without a provider the shortcut goes to the default registry", () => {
    const view = render(<Shortcut keys="k" />);
    expect(getDefaultShortcutRegistry().getShortcuts()).toHaveLength(1);
    view.unmount();
    expect(getDefaultShortcutRegistry().getShortcuts()).toEqual([]);
  });

  test("unmount between two presses: the second press cannot reach the handler", () => {
    const registry = makeTracked();
    let calls = 0;
    const view = render(
      under(
        registry,
        <Shortcut
          keys="k"
          onPress={() => {
            calls += 1;
          }}
        />,
      ),
    );
    pressK();
    view.unmount();
    pressK();
    expect(calls).toBe(1);
  });

  test("a handler that unmounts its own component still finishes normally", () => {
    const registry = makeTracked();
    const steps: string[] = [];
    const view = render(
      under(
        registry,
        <Shortcut
          keys="k"
          onPress={() => {
            steps.push("start");
            view.unmount();
            steps.push("end");
          }}
        />,
      ),
    );
    pressK();
    expect(steps).toEqual(["start", "end"]);
    expect(registry.getShortcuts()).toEqual([]);
  });

  test("two React roots share one listener and unmounting one keeps the other", () => {
    const spy = spyKeydown(document);
    const calls: string[] = [];
    const first = render(<Shortcut keys="a" onPress={() => calls.push("first")} />);
    render(<Shortcut keys="b" onPress={() => calls.push("second")} />);
    expect(spy.adds() - spy.removes()).toBe(1);
    first.unmount();
    expect(
      getDefaultShortcutRegistry()
        .getShortcuts()
        .map((entry) => entry.keys),
    ).toEqual(["b"]);
    keydown({ key: "a", code: "KeyA" });
    keydown({ key: "b", code: "KeyB" });
    expect(calls).toEqual(["second"]);
    expect(spy.adds() - spy.removes()).toBe(1);
    spy.restore();
  });
});

describe("useShortcut: StrictMode", () => {
  test("leaves one entry and one net listener, and one press runs the handler once", () => {
    const registry = makeTracked();
    const spy = spyKeydown(document);
    let calls = 0;
    render(
      <StrictMode>
        <Shortcut
          keys="k"
          onPress={() => {
            calls += 1;
          }}
        />
      </StrictMode>,
    );
    expect(registry.getShortcuts()).toEqual([]);
    expect(getDefaultShortcutRegistry().getShortcuts()).toHaveLength(1);
    expect(spy.adds() - spy.removes()).toBe(1);
    pressK();
    expect(calls).toBe(1);
    spy.restore();
  });

  test("under a provider it also leaves one entry and one net listener", () => {
    const registry = makeTracked();
    const spy = spyKeydown(document);
    const view = render(
      <StrictMode>{under(registry, <Shortcut keys="k" options={{ label: "Open" }} />)}</StrictMode>,
    );
    expect(registry.getShortcuts()).toHaveLength(1);
    expect(spy.adds() - spy.removes()).toBe(1);
    view.unmount();
    expect(registry.getShortcuts()).toEqual([]);
    expect(spy.adds() - spy.removes()).toBe(0);
    spy.restore();
  });
});

describe("useShortcut: handler and notifications", () => {
  test("registering notifies once: the first no-op update adds no second notification", () => {
    const registry = makeTracked();
    const notifications = countNotifications(registry);
    render(
      under(registry, <Shortcut keys="k" options={{ label: "Open", enableInInputs: true }} />),
    );
    expect(notifications.count).toBe(1);
  });

  test("a new inline handler on every render does not re-register or notify", () => {
    const registry = makeTracked();
    const notifications = countNotifications(registry);
    const view = render(under(registry, <Shortcut keys="k" onPress={() => {}} />));
    const before = registry.getShortcuts()[0];
    notifications.reset();
    for (let index = 0; index < 3; index += 1) {
      view.rerender(under(registry, <Shortcut keys="k" onPress={() => {}} />));
    }
    expect(notifications.count).toBe(0);
    expect(registry.getShortcuts()[0]).toBe(before);
  });

  test("the handler sees the latest props and state, with no re-registration", () => {
    const registry = makeTracked();
    const notifications = countNotifications(registry);
    const seen: number[] = [];
    let setCount: (value: number) => void = () => {};
    function Counter() {
      const [count, set] = useState(0);
      setCount = set;
      useShortcut("k", () => {
        seen.push(count);
      });
      return null;
    }
    render(under(registry, <Counter />));
    const id = registry.getShortcuts()[0]?.id;
    notifications.reset();
    pressK();
    act(() => setCount(1));
    pressK();
    act(() => setCount(2));
    pressK();
    expect(seen).toEqual([0, 1, 2]);
    expect(registry.getShortcuts()[0]?.id).toBe(id);
    expect(notifications.count).toBe(0);
  });

  test("a new handler through props replaces the old one", () => {
    const registry = makeTracked();
    const calls: string[] = [];
    const view = render(under(registry, <Shortcut keys="k" onPress={() => calls.push("old")} />));
    view.rerender(under(registry, <Shortcut keys="k" onPress={() => calls.push("new")} />));
    pressK();
    expect(calls).toEqual(["new"]);
  });
});

describe("useShortcut: enabled", () => {
  test("enabled false leaves no active entry and the handler does not run", () => {
    const registry = makeTracked();
    let calls = 0;
    render(
      under(
        registry,
        <Shortcut
          keys="k"
          options={{ enabled: false }}
          onPress={() => {
            calls += 1;
          }}
        />,
      ),
    );
    expect(registry.getActiveShortcuts()).toEqual([]);
    pressK();
    expect(calls).toBe(0);
  });

  test("turning enabled on makes the same entry active, and off makes it inactive again", () => {
    const registry = makeTracked();
    let calls = 0;
    const onPress = () => {
      calls += 1;
    };
    const view = render(
      under(registry, <Shortcut keys="k" options={{ enabled: false }} onPress={onPress} />),
    );
    const id = registry.getShortcuts()[0]?.id;
    view.rerender(
      under(registry, <Shortcut keys="k" options={{ enabled: true }} onPress={onPress} />),
    );
    expect(registry.getActiveShortcuts().map((entry) => entry.id)).toEqual([id as number]);
    pressK();
    expect(calls).toBe(1);
    view.rerender(
      under(registry, <Shortcut keys="k" options={{ enabled: false }} onPress={onPress} />),
    );
    expect(registry.getActiveShortcuts()).toEqual([]);
    pressK();
    expect(calls).toBe(1);
  });
});
