import { describe, expect, test } from "bun:test";
import type { ShortcutEntry } from "../../../src/core";
import { make, noop } from "../../helpers/make-registry";
import { press } from "../../helpers/press";

describe("update", () => {
  test("changes options, keeps id and order, and replaces the entry object", () => {
    const registry = make();
    const handle = registry.register("a", noop, { label: "One" });
    registry.register("b", noop);
    const before = registry.getShortcuts()[0] as ShortcutEntry;
    handle.update({ label: "Two", enabled: false });
    const after = registry.getShortcuts()[0] as ShortcutEntry;
    expect(after).not.toBe(before);
    expect(after.label).toBe("Two");
    expect(after.enabled).toBe(false);
    expect(after.id).toBe(before.id);
    expect(after.order).toBe(before.order);
    expect(registry.getShortcuts().map((entry) => entry.keys)).toEqual(["a", "b"]);
    expect(before.label).toBe("One");
  });

  test("a no-op update notifies nothing and keeps the snapshot instance", () => {
    const registry = make();
    const handle = registry.register("a", noop, { label: "One", ignoreWhenFocusWithin: ["#x"] });
    const snapshot = registry.getShortcuts();
    let notified = 0;
    registry.subscribe(() => (notified += 1));
    handle.update({});
    handle.update({ label: "One" });
    handle.update({ ignoreWhenFocusWithin: "#x" });
    handle.update({ ignoreWhenFocusWithin: ["#x"] });
    handle.update({ enabled: true, matchBy: "key", scope: "global", allowRepeat: false });
    expect(notified).toBe(0);
    expect(registry.getShortcuts()).toBe(snapshot);
  });

  test("a new handler alone is swapped without notifying", () => {
    const registry = make();
    const calls: string[] = [];
    const handle = registry.register("a", () => calls.push("old"));
    let notified = 0;
    registry.subscribe(() => (notified += 1));
    handle.update({ handler: () => calls.push("new") });
    registry.dispatch(press("a"));
    expect(calls).toEqual(["new"]);
    expect(notified).toBe(0);
  });

  test("a handler that is not a function throws and keeps the old one", () => {
    const registry = make();
    const calls: string[] = [];
    const handle = registry.register("a", () => calls.push("old"));
    expect(() => handle.update({ handler: "nope" as never })).toThrow(TypeError);
    registry.dispatch(press("a"));
    expect(calls).toEqual(["old"]);
  });

  test("a key present with undefined resets that option to its default", () => {
    const registry = make();
    const handle = registry.register("a", noop, {
      label: "One",
      scope: "panel",
      enabled: false,
      matchBy: "code",
      enableInInputs: true,
      ignoreWhenFocusWithin: ["#x"],
      preventDefault: false,
      allowRepeat: true,
    });
    handle.update({
      label: undefined,
      scope: undefined,
      enabled: undefined,
      matchBy: undefined,
      enableInInputs: undefined,
      ignoreWhenFocusWithin: undefined,
      preventDefault: undefined,
      allowRepeat: undefined,
    });
    expect(registry.getShortcuts()[0]).toMatchObject({
      label: undefined,
      scope: "global",
      enabled: true,
      matchBy: "key",
      enableInInputs: false,
      ignoreWhenFocusWithin: [],
      preventDefault: true,
      allowRepeat: false,
    });
  });

  test("an absent key keeps the current value", () => {
    const registry = make();
    const handle = registry.register("a", noop, { label: "One", scope: "panel" });
    handle.update({ enabled: false });
    expect(registry.getShortcuts()[0]).toMatchObject({ label: "One", scope: "panel" });
  });

  test("an invalid scope throws and leaves the entry unchanged", () => {
    const registry = make();
    const handle = registry.register("a", noop);
    const before = registry.getShortcuts();
    expect(() => handle.update({ scope: "" })).toThrow();
    expect(registry.getShortcuts()).toBe(before);
  });

  test("changing matchBy to code asserts the key can be matched by position", () => {
    const registry = make();
    const handle = registry.register("?", noop);
    const before = registry.getShortcuts();
    expect(() => handle.update({ matchBy: "code" })).toThrow();
    expect(registry.getShortcuts()).toBe(before);
    expect(registry.getShortcuts()[0]?.matchBy).toBe("key");
    const fine = registry.register("k", noop);
    fine.update({ matchBy: "code" });
    expect(registry.getShortcuts()[1]?.matchBy).toBe("code");
  });

  test("update and unregister after unregister are no-ops", () => {
    const registry = make();
    const handle = registry.register("a", noop);
    handle.unregister();
    let notified = 0;
    registry.subscribe(() => (notified += 1));
    handle.update({ label: "Late" });
    handle.unregister();
    expect(notified).toBe(0);
    expect(registry.getShortcuts()).toHaveLength(0);
  });

  test("update that changes the scope moves the entry to the new scope", () => {
    const registry = make();
    const calls: string[] = [];
    const handle = registry.register("a", () => calls.push("hit"), { scope: "panel" });
    expect(registry.dispatch(press("a"))).toBe(false);
    handle.update({ scope: "global" });
    expect(registry.dispatch(press("a"))).toBe(true);
    expect(calls).toEqual(["hit"]);
  });
});
