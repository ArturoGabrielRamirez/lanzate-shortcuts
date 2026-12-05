import { describe, expect, test } from "bun:test";
import { createShortcutRegistry } from "../../../src/core";
import { createCollectingRegistry } from "../../helpers/collecting-registry";
import { make, noop } from "../../helpers/make-registry";
import { press } from "../../helpers/press";

describe("a throwing onWarning", () => {
  test("never breaks registration and leaves fresh snapshots and notified subscribers", () => {
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: true,
      onWarning: () => {
        throw new Error("sink down");
      },
    });
    let notified = 0;
    registry.subscribe(() => (notified += 1));
    registry.register("a", noop);
    expect(() => registry.register("a", noop)).not.toThrow();
    expect(registry.getShortcuts()).toHaveLength(2);
    expect(notified).toBe(2);
  });

  test("an update that creates a conflict still applies and notifies", () => {
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: true,
      onWarning: () => {
        throw new Error("sink down");
      },
    });
    registry.register("a", noop);
    const handle = registry.register("a", noop, { enabled: false });
    let notified = 0;
    registry.subscribe(() => (notified += 1));
    expect(() => handle.update({ enabled: true })).not.toThrow();
    expect(registry.getShortcuts()[1]?.enabled).toBe(true);
    expect(notified).toBe(1);
  });
});

describe("dispose", () => {
  test("empties entries and stack, clears subscribers and makes stale handles no-ops", () => {
    const { registry } = createCollectingRegistry();
    const handle = registry.register("a", noop);
    registry.pushScope("panel", { exclusive: true });
    let notified = 0;
    registry.subscribe(() => (notified += 1));
    registry.dispose();
    expect(registry.getShortcuts()).toHaveLength(0);
    expect(registry.getActiveShortcuts()).toHaveLength(0);
    expect(registry.getActiveScopes()).toEqual(["global"]);
    expect(registry.dispatch(press("a"))).toBe(false);
    handle.update({ label: "Late" });
    handle.unregister();
    expect(registry.getShortcuts()).toHaveLength(0);
    expect(notified).toBe(0);
  });

  test("a stale pop after dispose does not disturb a reused registry", () => {
    const registry = make();
    const stale = registry.pushScope("panel");
    registry.dispose();
    const fresh = registry.pushScope("other");
    stale();
    expect(registry.getActiveScopes()).toEqual(["other", "global"]);
    fresh();
    expect(registry.getActiveScopes()).toEqual(["global"]);
  });

  test("the registry works again from empty after dispose", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("old"));
    registry.dispose();
    const handle = registry.register("a", () => calls.push("new"));
    expect(registry.dispatch(press("a"))).toBe(true);
    expect(calls).toEqual(["new"]);
    expect(handle.id).toBeGreaterThan(1);
  });

  test("snapshots are rebuilt after dispose", () => {
    const registry = make();
    registry.register("a", noop);
    const before = registry.getShortcuts();
    registry.dispose();
    expect(registry.getShortcuts()).not.toBe(before);
  });
});
