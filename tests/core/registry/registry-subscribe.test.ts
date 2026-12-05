import { describe, expect, test } from "bun:test";
import { createMemoryStorage, createShortcutRegistry } from "../../../src/core";
import { make, noop } from "../../helpers/make-registry";

describe("snapshots and listing", () => {
  test("getShortcuts is frozen, in registration order, and the same instance until a mutation", () => {
    const registry = make();
    registry.register("a", noop);
    const first = registry.getShortcuts();
    expect(registry.getShortcuts()).toBe(first);
    expect(Object.isFrozen(first)).toBe(true);
    registry.register("b", noop);
    const second = registry.getShortcuts();
    expect(second).not.toBe(first);
    expect(second.map((entry) => entry.keys)).toEqual(["a", "b"]);
  });

  test("disabled entries stay in getShortcuts", () => {
    const registry = make();
    registry.register("a", noop, { enabled: false });
    expect(registry.getShortcuts()).toHaveLength(1);
  });

  test("an empty registry returns an empty frozen array", () => {
    const registry = make();
    expect(registry.getShortcuts()).toEqual([]);
    expect(Object.isFrozen(registry.getShortcuts())).toBe(true);
  });
});

describe("subscribe", () => {
  test("fires once per register, unregister, effective update and scope push and pop", () => {
    const registry = make();
    let notified = 0;
    registry.subscribe(() => (notified += 1));
    const handle = registry.register("a", noop);
    expect(notified).toBe(1);
    handle.update({ label: "x" });
    expect(notified).toBe(2);
    const pop = registry.pushScope("panel");
    expect(notified).toBe(3);
    pop();
    expect(notified).toBe(4);
    handle.unregister();
    expect(notified).toBe(5);
  });

  test("does not fire on hint mode changes", () => {
    const registry = createShortcutRegistry({
      platform: "other",
      hintMode: { storage: createMemoryStorage() },
    });
    let notified = 0;
    registry.subscribe(() => (notified += 1));
    registry.hintMode.setMode("inline");
    expect(notified).toBe(0);
  });

  test("the same function twice is one subscription", () => {
    const registry = make();
    let notified = 0;
    const listener = () => (notified += 1);
    registry.subscribe(listener);
    const unsubscribe = registry.subscribe(listener);
    registry.register("a", noop);
    expect(notified).toBe(1);
    unsubscribe();
    registry.register("b", noop);
    expect(notified).toBe(1);
  });

  test("unsubscribing during notification works: the round runs on a copy", () => {
    const registry = make();
    const calls: string[] = [];
    const unsubscribeB: Array<() => void> = [];
    const unsubscribeA = registry.subscribe(() => {
      calls.push("a");
      unsubscribeA();
      unsubscribeB[0]?.();
    });
    unsubscribeB.push(registry.subscribe(() => calls.push("b")));
    registry.register("a", noop);
    expect(calls).toEqual(["a", "b"]);
    registry.register("b", noop);
    expect(calls).toEqual(["a", "b"]);
  });

  test("the state is consistent when listeners run", () => {
    const registry = make();
    const seen: number[] = [];
    registry.subscribe(() => seen.push(registry.getShortcuts().length));
    const handle = registry.register("a", noop);
    handle.unregister();
    expect(seen).toEqual([1, 0]);
  });
});
