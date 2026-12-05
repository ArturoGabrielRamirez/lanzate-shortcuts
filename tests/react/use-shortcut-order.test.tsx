import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  spyOn,
  test,
} from "bun:test";
import { cleanupDom, setupDom } from "../dom";
import { act, cleanup, render } from "@testing-library/react";
import { useLayoutEffect, useState } from "react";
import type { ReactNode } from "react";
import type { ShortcutRegistry } from "../../src/core";
import { ShortcutProvider, useShortcut } from "../../src/react";
import { ErrorBoundary } from "../helpers/error-boundary";
import { keydown } from "../helpers/keydown";
import { resetListenerState } from "../helpers/listener-state";
import { Shortcut } from "../helpers/shortcut-probes";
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
  keydown({ key: "k", code: "KeyK" });
}

function Parent({ log, children }: { log: string[]; children?: ReactNode }) {
  useShortcut("k", () => log.push("parent"));
  return <>{children}</>;
}

describe("useShortcut: effect order and who wins (spec 4.11)", () => {
  test("a parent beats its child when both register the same combination", () => {
    const registry = makeTracked();
    const log: string[] = [];
    render(
      under(
        registry,
        <Parent log={log}>
          <Shortcut keys="k" onPress={() => log.push("child")} />
        </Parent>,
      ),
    );
    const [child, parent] = [...registry.getShortcuts()].sort((a, b) => a.order - b.order);
    expect(child?.order).toBeLessThan(parent?.order ?? 0);
    pressK();
    expect(log).toEqual(["parent"]);
  });

  test("the later sibling beats the earlier one", () => {
    const registry = makeTracked();
    const log: string[] = [];
    render(
      under(
        registry,
        <>
          <Shortcut keys="k" onPress={() => log.push("first")} />
          <Shortcut keys="k" onPress={() => log.push("second")} />
        </>,
      ),
    );
    pressK();
    expect(log).toEqual(["second"]);
  });

  test("changing the keys of the losing sibling to a free key and back flips the winner", () => {
    const registry = makeTracked();
    const log: string[] = [];
    const tree = (firstKeys: string) =>
      under(
        registry,
        <>
          <Shortcut keys={firstKeys} onPress={() => log.push("first")} />
          <Shortcut keys="k" onPress={() => log.push("second")} />
        </>,
      );
    const view = render(tree("k"));
    pressK();
    expect(log).toEqual(["second"]);

    view.rerender(tree("x"));
    view.rerender(tree("k"));
    pressK();
    expect(log).toEqual(["second", "first"]);
  });

  test("a scope change also re-registers with a higher order", () => {
    const registry = makeTracked();
    const tree = (scope: string) =>
      under(
        registry,
        <>
          <Shortcut keys="k" options={{ scope }} />
          <Shortcut keys="j" />
        </>,
      );
    const view = render(tree("one"));
    const before = registry.getShortcuts().find((entry) => entry.keys === "k");
    view.rerender(tree("two"));
    const after = registry.getShortcuts().find((entry) => entry.keys === "k");
    const other = registry.getShortcuts().find((entry) => entry.keys === "j");
    expect(after?.order).toBeGreaterThan(before?.order ?? Infinity);
    expect(after?.order).toBeGreaterThan(other?.order ?? Infinity);
  });
});

describe("useShortcut: the passive-effect window (code review finding 1, current behavior)", () => {
  test("a keydown sent from a layout effect on mount reaches nobody: registration is in a passive effect", () => {
    const registry = makeTracked();
    let calls = 0;
    function Eager() {
      useShortcut("k", () => {
        calls += 1;
      });
      useLayoutEffect(() => {
        pressK();
      }, []);
      return null;
    }
    render(under(registry, <Eager />));
    expect(calls).toBe(0);
    pressK();
    expect(calls).toBe(1);
  });

  test("a keydown sent from a layout effect after a state change still sees the previous handler", () => {
    const registry = makeTracked();
    const seen: number[] = [];
    let setCount: (value: number) => void = () => {};
    function Window() {
      const [count, set] = useState(0);
      setCount = set;
      useShortcut("k", () => seen.push(count));
      useLayoutEffect(() => {
        if (count === 1) pressK();
      }, [count]);
      return null;
    }
    render(under(registry, <Window />));
    act(() => setCount(1));
    expect(seen).toEqual([0]);
    pressK();
    expect(seen).toEqual([0, 1]);
  });
});

describe("useShortcut: a throwing registry subscriber (spec 4.11, known behavior)", () => {
  test("register stores the entry before notifying, so a throwing subscriber leaves a ghost entry", () => {
    const quiet = spyOn(console, "error").mockImplementation(() => {});
    const registry = makeTracked();
    registry.subscribe(() => {
      throw new Error("subscriber failed");
    });
    const errors: unknown[] = [];
    const calls: string[] = [];
    const view = render(
      <ErrorBoundary onError={(error) => errors.push(error)}>
        {under(registry, <Shortcut keys="k" onPress={() => calls.push("ran")} />)}
      </ErrorBoundary>,
    );
    expect((errors[0] as Error).message).toBe("subscriber failed");
    expect(registry.getShortcuts()).toHaveLength(1);
    view.unmount();
    expect(registry.getShortcuts()).toHaveLength(1);
    pressK();
    expect(calls).toEqual(["ran"]);
    quiet.mockRestore();
  });
});
