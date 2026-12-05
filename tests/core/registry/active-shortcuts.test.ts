import { describe, expect, test } from "bun:test";
import { createShortcutRegistry } from "../../../src/core";

const noop = () => {};

function make(platform: "mac" | "other" = "other") {
  return createShortcutRegistry({ platform, warnings: false });
}

function labels(registry: ReturnType<typeof make>): (string | undefined)[] {
  return registry.getActiveShortcuts().map((entry) => entry.label);
}

describe("getActiveShortcuts", () => {
  test("lists enabled entries in reachable scopes: top scope first, then highest order first", () => {
    const registry = make();
    registry.register("a", noop, { label: "global old" });
    registry.register("b", noop, { label: "global new" });
    registry.register("c", noop, { label: "panel", scope: "panel" });
    registry.pushScope("panel");
    expect(labels(registry)).toEqual(["panel", "global new", "global old"]);
  });

  test("an unreachable scope is not listed", () => {
    const registry = make();
    registry.register("a", noop, { label: "panel", scope: "panel" });
    expect(labels(registry)).toEqual([]);
    const pop = registry.pushScope("panel");
    expect(labels(registry)).toEqual(["panel"]);
    pop();
    expect(labels(registry)).toEqual([]);
  });

  test("disabled entries are excluded but stay in getShortcuts", () => {
    const registry = make();
    registry.register("a", noop, { label: "off", enabled: false });
    registry.register("b", noop, { label: "on" });
    expect(labels(registry)).toEqual(["on"]);
    expect(registry.getShortcuts()).toHaveLength(2);
  });

  test("the same combination in two scopes lists only the higher scope", () => {
    const registry = make();
    registry.register("a", noop, { label: "global" });
    registry.register("a", noop, { label: "panel", scope: "panel" });
    registry.pushScope("panel");
    expect(labels(registry)).toEqual(["panel"]);
  });

  test("the same combination in one scope lists only the winner", () => {
    const registry = make();
    registry.register("a", noop, { label: "first" });
    registry.register("a", noop, { label: "second" });
    expect(labels(registry)).toEqual(["second"]);
  });

  test("different combinations in different scopes are all listed", () => {
    const registry = make();
    registry.register("a", noop, { label: "global" });
    registry.register("b", noop, { label: "panel", scope: "panel" });
    registry.pushScope("panel");
    expect(labels(registry)).toEqual(["panel", "global"]);
  });

  test("an exclusive scope hides every scope below it", () => {
    const registry = make();
    registry.register("a", noop, { label: "global" });
    registry.register("b", noop, { label: "page", scope: "page" });
    registry.register("c", noop, { label: "modal", scope: "modal" });
    registry.pushScope("page");
    registry.pushScope("modal", { exclusive: true });
    expect(labels(registry)).toEqual(["modal"]);
  });

  test("an exclusive scope not on top still hides what is below it", () => {
    const registry = make();
    registry.register("a", noop, { label: "global" });
    registry.register("b", noop, { label: "menu", scope: "menu" });
    registry.register("c", noop, { label: "tooltip", scope: "tooltip" });
    registry.pushScope("menu", { exclusive: true });
    registry.pushScope("tooltip");
    expect(labels(registry)).toEqual(["tooltip", "menu"]);
  });

  test("different matchBy values do not shadow each other", () => {
    const registry = make();
    registry.register("k", noop, { label: "key" });
    registry.register("k", noop, { label: "code", matchBy: "code" });
    expect(labels(registry)).toEqual(["code", "key"]);
  });

  test("mod+k and meta+k collapse on mac but not on other", () => {
    const mac = make("mac");
    mac.register("mod+k", noop, { label: "mod" });
    mac.register("meta+k", noop, { label: "meta" });
    expect(labels(mac)).toEqual(["meta"]);
    const other = make("other");
    other.register("mod+k", noop, { label: "mod" });
    other.register("meta+k", noop, { label: "meta" });
    expect(labels(other)).toEqual(["meta", "mod"]);
  });

  test("entries without a label are listed with label undefined", () => {
    const registry = make();
    registry.register("a", noop);
    expect(labels(registry)).toEqual([undefined]);
  });
});

describe("coverage rule", () => {
  test("a higher entry with ignoreWhenFocusWithin does not shadow the lower one", () => {
    const registry = make();
    registry.register("a", noop, { label: "global" });
    registry.register("a", noop, {
      label: "panel",
      scope: "panel",
      ignoreWhenFocusWithin: ".editor",
    });
    registry.pushScope("panel");
    expect(labels(registry)).toEqual(["panel", "global"]);
  });

  test("a higher entry that is blocked in inputs does not shadow a lower one that runs in inputs", () => {
    const registry = make();
    registry.register("a", noop, { label: "global", enableInInputs: true });
    registry.register("a", noop, { label: "panel", scope: "panel" });
    registry.pushScope("panel");
    expect(labels(registry)).toEqual(["panel", "global"]);
  });

  test("a higher entry that runs in inputs shadows a lower one that does not", () => {
    const registry = make();
    registry.register("a", noop, { label: "global" });
    registry.register("a", noop, { label: "panel", scope: "panel", enableInInputs: true });
    registry.pushScope("panel");
    expect(labels(registry)).toEqual(["panel"]);
  });

  test("a higher entry that runs in inputs shadows a lower one that does too", () => {
    const registry = make();
    registry.register("a", noop, { label: "global", enableInInputs: true });
    registry.register("a", noop, { label: "panel", scope: "panel", enableInInputs: true });
    registry.pushScope("panel");
    expect(labels(registry)).toEqual(["panel"]);
  });

  test("the rule also applies inside one scope", () => {
    const registry = make();
    registry.register("a", noop, { label: "old", enableInInputs: true });
    registry.register("a", noop, { label: "new" });
    expect(labels(registry)).toEqual(["new", "old"]);
  });
});

describe("snapshot stability", () => {
  test("is frozen and the same instance until something changes", () => {
    const registry = make();
    registry.register("a", noop);
    const first = registry.getActiveShortcuts();
    expect(registry.getActiveShortcuts()).toBe(first);
    expect(Object.isFrozen(first)).toBe(true);
    registry.register("b", noop);
    expect(registry.getActiveShortcuts()).not.toBe(first);
  });

  test("changes after a scope push and after an effective update, not after a no-op update", () => {
    const registry = make();
    const handle = registry.register("a", noop, { label: "x" });
    const first = registry.getActiveShortcuts();
    handle.update({ label: "x" });
    expect(registry.getActiveShortcuts()).toBe(first);
    handle.update({ label: "y" });
    const second = registry.getActiveShortcuts();
    expect(second).not.toBe(first);
    registry.pushScope("panel");
    expect(registry.getActiveShortcuts()).not.toBe(second);
  });

  test("an empty registry returns an empty frozen array", () => {
    const registry = make();
    expect(registry.getActiveShortcuts()).toEqual([]);
    expect(Object.isFrozen(registry.getActiveShortcuts())).toBe(true);
  });
});
