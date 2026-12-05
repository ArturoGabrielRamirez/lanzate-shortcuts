import { describe, expect, test } from "bun:test";
import { GLOBAL_SCOPE, createShortcutRegistry } from "../../../src/core";
import { press } from "../../helpers/press";

function make() {
  return createShortcutRegistry({ platform: "other", warnings: false });
}

describe("scope stack", () => {
  test("starts with only the global scope", () => {
    expect(make().getActiveScopes()).toEqual([GLOBAL_SCOPE]);
    expect(GLOBAL_SCOPE).toBe("global");
  });

  test("nested scopes are listed top first and end with global", () => {
    const registry = make();
    registry.pushScope("page");
    registry.pushScope("panel");
    expect(registry.getActiveScopes()).toEqual(["panel", "page", "global"]);
  });

  test("a scope that is not pushed is inactive", () => {
    const registry = make();
    let ran = 0;
    registry.register("a", () => (ran += 1), { scope: "panel" });
    expect(registry.dispatch(press("a"))).toBe(false);
    const pop = registry.pushScope("panel");
    expect(registry.dispatch(press("a"))).toBe(true);
    pop();
    expect(registry.dispatch(press("a"))).toBe(false);
    expect(ran).toBe(1);
  });

  test("a key with no match in the top scope falls through to the scope below", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("global a"));
    registry.register("b", () => calls.push("panel b"), { scope: "panel" });
    registry.pushScope("panel");
    expect(registry.dispatch(press("a"))).toBe(true);
    expect(registry.dispatch(press("b"))).toBe(true);
    expect(registry.dispatch(press("c"))).toBe(false);
    expect(calls).toEqual(["global a", "panel b"]);
  });

  test("the same key in different scopes: the innermost scope wins", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("global"));
    registry.register("a", () => calls.push("panel"), { scope: "panel" });
    registry.pushScope("panel");
    registry.dispatch(press("a"));
    expect(calls).toEqual(["panel"]);
  });

  test("an inner scope wins over an outer one even when the outer registered later", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("panel"), { scope: "panel" });
    registry.register("a", () => calls.push("global"));
    registry.pushScope("panel");
    registry.dispatch(press("a"));
    expect(calls).toEqual(["panel"]);
  });

  test("the same scope pushed twice is listed once and each pop removes its own push", () => {
    const registry = make();
    const first = registry.pushScope("panel");
    const second = registry.pushScope("panel");
    expect(registry.getActiveScopes()).toEqual(["panel", "global"]);
    first();
    expect(registry.getActiveScopes()).toEqual(["panel", "global"]);
    second();
    expect(registry.getActiveScopes()).toEqual(["global"]);
  });

  test("popping is idempotent and notifies once", () => {
    const registry = make();
    let notified = 0;
    registry.subscribe(() => (notified += 1));
    const pop = registry.pushScope("panel");
    pop();
    pop();
    expect(notified).toBe(2);
    expect(registry.getActiveScopes()).toEqual(["global"]);
  });

  test("global is implicit and cannot be popped; pushing it explicitly is harmless", () => {
    const registry = make();
    const pop = registry.pushScope("global");
    expect(registry.getActiveScopes()).toEqual(["global"]);
    pop();
    expect(registry.getActiveScopes()).toEqual(["global"]);
    registry.register("a", () => {});
    expect(registry.dispatch(press("a"))).toBe(true);
  });

  test("an empty scope id throws", () => {
    expect(() => make().pushScope("")).toThrow();
  });

  test("getActiveScopes is frozen and the same instance until the stack changes", () => {
    const registry = make();
    const before = registry.getActiveScopes();
    expect(registry.getActiveScopes()).toBe(before);
    expect(Object.isFrozen(before)).toBe(true);
    registry.pushScope("panel");
    expect(registry.getActiveScopes()).not.toBe(before);
  });
});

describe("exclusive scopes (modals)", () => {
  test("with a match the modal handler runs and the page shortcut does not", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("escape", () => calls.push("page escape"));
    registry.register("escape", () => calls.push("modal escape"), { scope: "modal" });
    registry.pushScope("modal", { exclusive: true });
    expect(registry.dispatch(press("x", { key: "Escape", code: "Escape" }))).toBe(true);
    expect(calls).toEqual(["modal escape"]);
  });

  test("without a match dispatch returns false and global does not fire", () => {
    const registry = make();
    let ran = 0;
    registry.register("a", () => (ran += 1));
    registry.pushScope("modal", { exclusive: true });
    const event = press("a");
    expect(registry.dispatch(event)).toBe(false);
    expect(event.preventDefaultCalls).toBe(0);
    expect(ran).toBe(0);
    expect(registry.getActiveScopes()).toEqual(["modal"]);
  });

  test("popping the modal restores the page shortcuts", () => {
    const registry = make();
    registry.register("a", () => {});
    const pop = registry.pushScope("modal", { exclusive: true });
    expect(registry.dispatch(press("a"))).toBe(false);
    pop();
    expect(registry.dispatch(press("a"))).toBe(true);
    expect(registry.getActiveScopes()).toEqual(["global"]);
  });

  test("an exclusive scope that is not on top still cuts what is below it", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("global"));
    registry.register("a", () => calls.push("menu"), { scope: "menu" });
    registry.register("b", () => calls.push("tooltip b"), { scope: "tooltip" });
    registry.pushScope("page");
    registry.pushScope("menu", { exclusive: true });
    registry.pushScope("tooltip");
    expect(registry.getActiveScopes()).toEqual(["tooltip", "menu"]);
    registry.dispatch(press("a"));
    registry.dispatch(press("b"));
    expect(calls).toEqual(["menu", "tooltip b"]);
  });

  test("the topmost exclusive scope is the last reachable one", () => {
    const registry = make();
    registry.pushScope("lower", { exclusive: true });
    registry.pushScope("upper", { exclusive: true });
    expect(registry.getActiveScopes()).toEqual(["upper"]);
  });

  test("a pop in StrictMode order (push, pop, push) leaves one exclusive scope", () => {
    const registry = make();
    const firstPop = registry.pushScope("modal", { exclusive: true });
    firstPop();
    const secondPop = registry.pushScope("modal", { exclusive: true });
    expect(registry.getActiveScopes()).toEqual(["modal"]);
    firstPop(); // a late double pop of the first push must not remove the second
    expect(registry.getActiveScopes()).toEqual(["modal"]);
    secondPop();
    expect(registry.getActiveScopes()).toEqual(["global"]);
  });

  test("push1, push2, pop1 (late), pop2, pop2 keeps the stack correct", () => {
    const registry = make();
    const pop1 = registry.pushScope("modal", { exclusive: true });
    const pop2 = registry.pushScope("modal", { exclusive: true });
    pop1();
    expect(registry.getActiveScopes()).toEqual(["modal"]);
    pop2();
    pop2();
    expect(registry.getActiveScopes()).toEqual(["global"]);
  });

  test("the same exclusive id pushed twice has no duplicates in getActiveScopes", () => {
    const registry = make();
    registry.pushScope("modal", { exclusive: true });
    registry.pushScope("modal", { exclusive: true });
    expect(registry.getActiveScopes()).toEqual(["modal"]);
  });

  test("exclusive false (or undefined) does not cut the stack", () => {
    const registry = make();
    registry.pushScope("a", { exclusive: false });
    registry.pushScope("b", { exclusive: undefined });
    expect(registry.getActiveScopes()).toEqual(["b", "a", "global"]);
  });
});
