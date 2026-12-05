import { describe, expect, test } from "bun:test";
import { createRegistryWithHooks } from "../../../src/core/registry/registry";

const noop = () => {};

function make() {
  const calls: string[] = [];
  const registry = createRegistryWithHooks(
    { platform: "other", warnings: false },
    { onFirstRegister: () => calls.push("first"), onEmpty: () => calls.push("empty") },
  );
  return { registry, calls };
}

describe("internal listener hooks", () => {
  test("onFirstRegister fires only on the 0 to 1 transition", () => {
    const { registry, calls } = make();
    registry.register("a", noop);
    registry.register("b", noop);
    expect(calls).toEqual(["first"]);
  });

  test("onEmpty fires only when the last shortcut is unregistered", () => {
    const { registry, calls } = make();
    const a = registry.register("a", noop);
    const b = registry.register("b", noop);
    a.unregister();
    expect(calls).toEqual(["first"]);
    b.unregister();
    expect(calls).toEqual(["first", "empty"]);
    b.unregister();
    expect(calls).toEqual(["first", "empty"]);
  });

  test("a failed registration fires nothing", () => {
    const { registry, calls } = make();
    expect(() => registry.register("mod++k", noop)).toThrow();
    expect(calls).toEqual([]);
  });

  test("scope pushes and updates do not fire hooks", () => {
    const { registry, calls } = make();
    const handle = registry.register("a", noop);
    registry.pushScope("panel")();
    handle.update({ label: "x" });
    expect(calls).toEqual(["first"]);
  });

  test("dispose fires onEmpty once when there were entries, and not when there were none", () => {
    const { registry, calls } = make();
    registry.dispose();
    expect(calls).toEqual([]);
    registry.register("a", noop);
    registry.register("b", noop);
    registry.dispose();
    expect(calls).toEqual(["first", "empty"]);
  });

  test("the registry can be reused after dispose and fires onFirstRegister again", () => {
    const { registry, calls } = make();
    registry.register("a", noop);
    registry.dispose();
    registry.register("a", noop);
    expect(calls).toEqual(["first", "empty", "first"]);
  });

  test("onEmpty runs before subscribers are notified of the last unregister", () => {
    const { registry, calls } = make();
    const handle = registry.register("a", noop);
    registry.subscribe(() => calls.push("notify"));
    handle.unregister();
    expect(calls).toEqual(["first", "empty", "notify"]);
  });

  test("hooks are optional", () => {
    const registry = createRegistryWithHooks({ platform: "other" });
    expect(() => registry.register("a", noop).unregister()).not.toThrow();
  });
});
