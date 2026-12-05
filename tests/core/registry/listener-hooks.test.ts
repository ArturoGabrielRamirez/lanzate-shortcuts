import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../../dom";
import { createListenerHooks } from "../../../src/core/registry/listener-hooks";
import { keydown } from "../../helpers/keydown";
import { getListenerState, resetListenerState } from "../../helpers/listener-state";
import { spyKeydown } from "../../helpers/spy-keydown";

beforeAll(setupDom);
afterAll(cleanupDom);
beforeEach(resetListenerState);
afterEach(resetListenerState);

describe("createListenerHooks", () => {
  test("onFirstRegister attaches the dispatcher and onEmpty detaches it", () => {
    const calls: string[] = [];
    const hooks = createListenerHooks();
    hooks.onFirstRegister?.(() => {
      calls.push("dispatch");
      return false;
    });
    keydown({ key: "a", code: "KeyA" });
    expect(calls).toEqual(["dispatch"]);
    hooks.onEmpty?.();
    keydown({ key: "a", code: "KeyA" });
    expect(calls).toEqual(["dispatch"]);
    expect(getListenerState()?.dispatchers.size).toBe(0);
  });

  test("a second onFirstRegister without onEmpty replaces the dispatcher instead of doubling it", () => {
    const calls: string[] = [];
    const hooks = createListenerHooks();
    hooks.onFirstRegister?.(() => (calls.push("old"), false));
    hooks.onFirstRegister?.(() => (calls.push("new"), false));
    expect(getListenerState()?.dispatchers.size).toBe(1);
    keydown({ key: "a", code: "KeyA" });
    expect(calls).toEqual(["new"]);
    hooks.onEmpty?.();
  });

  test("onEmpty before any registration and repeated onEmpty are no-ops", () => {
    const hooks = createListenerHooks();
    const spy = spyKeydown(document);
    expect(() => {
      hooks.onEmpty?.();
      hooks.onEmpty?.();
    }).not.toThrow();
    expect(spy.removes()).toBe(0);
    spy.restore();
  });

  test("each hooks object detaches only its own dispatcher", () => {
    const calls: string[] = [];
    const one = createListenerHooks();
    const two = createListenerHooks();
    one.onFirstRegister?.(() => (calls.push("one"), false));
    two.onFirstRegister?.(() => (calls.push("two"), false));
    one.onEmpty?.();
    keydown({ key: "a", code: "KeyA" });
    expect(calls).toEqual(["two"]);
    two.onEmpty?.();
  });
});
