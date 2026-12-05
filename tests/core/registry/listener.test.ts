import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../../dom";
import { createShortcutRegistry, getDefaultShortcutRegistry } from "../../../src/core";
import { keydown } from "../../helpers/keydown";
import { getListenerState, resetListenerState } from "../../helpers/listener-state";
import { spyKeydown } from "../../helpers/spy-keydown";

const noop = () => {};
const make = () => createShortcutRegistry({ platform: "other", warnings: false });

beforeAll(setupDom);
afterAll(cleanupDom);
beforeEach(resetListenerState);
afterEach(resetListenerState);

describe("one shared keydown listener", () => {
  test("nothing is added to the document before the first registration", () => {
    const spy = spyKeydown(document);
    make();
    expect(spy.adds()).toBe(0);
    spy.restore();
  });

  test("the first registration adds exactly one listener", () => {
    const spy = spyKeydown(document);
    const registry = make();
    registry.register("a", noop);
    expect(spy.adds()).toBe(1);
    expect(spy.removes()).toBe(0);
    spy.restore();
  });

  test("more shortcuts on the same registry add nothing", () => {
    const registry = make();
    registry.register("a", noop);
    const spy = spyKeydown(document);
    registry.register("b", noop);
    registry.register("c", noop);
    expect(spy.adds()).toBe(0);
    spy.restore();
  });

  test("two isolated registries and the default registry share one listener", () => {
    const spy = spyKeydown(document);
    const first = make();
    const second = make();
    const defaults = getDefaultShortcutRegistry();
    const handles = [
      first.register("a", noop),
      second.register("b", noop),
      defaults.register("c", noop),
    ];
    expect(spy.adds()).toBe(1);
    handles[0]?.unregister();
    handles[1]?.unregister();
    expect(spy.removes()).toBe(0);
    handles[2]?.unregister();
    expect(spy.removes()).toBe(1);
    spy.restore();
  });

  test("the listener is removed only when the last shortcut of the last registry goes", () => {
    const registry = make();
    const a = registry.register("a", noop);
    const b = registry.register("b", noop);
    const spy = spyKeydown(document);
    a.unregister();
    expect(spy.removes()).toBe(0);
    b.unregister();
    expect(spy.removes()).toBe(1);
    expect(getListenerState()?.target).toBeUndefined();
    spy.restore();
  });

  test("dispose detaches the registry and removes the listener when it was the last", () => {
    const registry = make();
    registry.register("a", noop);
    registry.register("b", noop);
    const spy = spyKeydown(document);
    registry.dispose();
    expect(spy.removes()).toBe(1);
    expect(getListenerState()?.dispatchers.size).toBe(0);
    spy.restore();
  });

  test("dispose of one registry keeps the listener for another that still has shortcuts", () => {
    const first = make();
    const second = make();
    first.register("a", noop);
    second.register("b", noop);
    const spy = spyKeydown(document);
    first.dispose();
    expect(spy.removes()).toBe(0);
    expect(getListenerState()?.dispatchers.size).toBe(1);
    second.dispose();
    expect(spy.removes()).toBe(1);
    spy.restore();
  });

  test("register, unregister, register churn (StrictMode style) leaves exactly one listener", () => {
    const registry = make();
    const spy = spyKeydown(document);
    for (let index = 0; index < 3; index += 1) registry.register("a", noop).unregister();
    registry.register("a", noop);
    expect(spy.adds() - spy.removes()).toBe(1);
    expect(getListenerState()?.dispatchers.size).toBe(1);
    spy.restore();
  });

  test("churn while another registry stays attached keeps one dispatcher per registry", () => {
    const other = make();
    other.register("z", noop);
    const registry = make();
    registry.register("a", noop).unregister();
    registry.register("a", noop).unregister();
    registry.register("a", noop);
    expect(getListenerState()?.dispatchers.size).toBe(2);
  });

  test("a re-registered registry is listened to again after a full detach", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("first")).unregister();
    registry.register("a", () => calls.push("second"));
    keydown({ key: "a", code: "KeyA" });
    expect(calls).toEqual(["second"]);
  });
});

describe("document replaced while attached (test environments)", () => {
  test("a real keydown on the new document runs the handler and the old document is cleaned", () => {
    const oldDocument = document;
    const oldSpy = spyKeydown(oldDocument);
    const first = make();
    first.register("a", noop);
    expect(oldSpy.adds()).toBe(1);

    cleanupDom();
    setupDom();
    expect(document).not.toBe(oldDocument);

    const newSpy = spyKeydown(document);
    const calls: string[] = [];
    const second = make();
    second.register("b", () => calls.push("b"));
    expect(newSpy.adds()).toBe(1);
    expect(oldSpy.removes()).toBe(1);
    expect(getListenerState()?.target).toBe(document);

    keydown({ key: "b", code: "KeyB" });
    expect(calls).toEqual(["b"]);

    second.dispose();
    first.dispose();
    expect(newSpy.removes()).toBe(1);
    newSpy.restore();
    oldSpy.restore();
  });
});

describe("no document yet", () => {
  test("registering without a document stores the dispatcher and adds nothing; the next attach adds the listener", () => {
    const before = make();
    cleanupDom();
    expect(typeof document).toBe("undefined");
    const calls: string[] = [];
    expect(() => before.register("a", () => calls.push("a"))).not.toThrow();
    expect(getListenerState()?.dispatchers.size).toBe(1);
    expect(getListenerState()?.target).toBeUndefined();

    setupDom();
    const spy = spyKeydown(document);
    const after = make();
    after.register("b", () => calls.push("b"));
    expect(spy.adds()).toBe(1);
    keydown({ key: "b", code: "KeyB" });
    keydown({ key: "a", code: "KeyA" });
    expect(calls).toEqual(["b", "a"]);
    spy.restore();
  });
});
