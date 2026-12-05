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
import { cleanupDom, setupDom } from "../../dom";
import { createShortcutRegistry, getDefaultShortcutRegistry } from "../../../src/core";
import { attachDispatcher } from "../../../src/core/registry/listener";
import { keydown } from "../../helpers/keydown";
import { resetListenerState } from "../../helpers/listener-state";

const noop = () => {};
const make = () => createShortcutRegistry({ platform: "other", warnings: false });
const A = { key: "a", code: "KeyA" };

beforeAll(setupDom);
afterAll(cleanupDom);
beforeEach(resetListenerState);
afterEach(resetListenerState);

describe("dispatch order across registries", () => {
  test("registries run in attach order and the first one that handles the event stops the rest", () => {
    const calls: string[] = [];
    const defaults = getDefaultShortcutRegistry();
    const first = make();
    const second = make();
    first.register("a", () => calls.push("first"));
    defaults.register("a", () => calls.push("default"));
    second.register("a", () => calls.push("second"));
    keydown(A);
    expect(calls).toEqual(["first"]);
  });

  test("a registry that does not match lets the next one run", () => {
    const calls: string[] = [];
    const first = make();
    const second = make();
    first.register("b", () => calls.push("first"));
    second.register("a", () => calls.push("second"));
    keydown(A);
    expect(calls).toEqual(["second"]);
  });
});

// A handler cannot detach another registry and still let the loop go on (a handler that ran consumes the event), so
// these two cases drive the internal `attachDispatcher` with plain dispatcher functions.
describe("attach and detach during an event", () => {
  test("a dispatcher detached mid-event by an earlier one is skipped", () => {
    const calls: string[] = [];
    let detachSecond = noop;
    const detachFirst = attachDispatcher(() => {
      calls.push("first");
      detachSecond();
      return false;
    });
    detachSecond = attachDispatcher(() => {
      calls.push("second");
      return false;
    });
    const detachThird = attachDispatcher(() => {
      calls.push("third");
      return false;
    });
    keydown(A);
    expect(calls).toEqual(["first", "third"]);
    detachFirst();
    detachThird();
  });

  test("a dispatcher attached mid-event waits for the next event", () => {
    const calls: string[] = [];
    let detachLate = noop;
    const detachEarly = attachDispatcher(() => {
      if (calls.length === 0) {
        detachLate = attachDispatcher(() => {
          calls.push("late");
          return false;
        });
      }
      calls.push("early");
      return false;
    });
    keydown(A);
    expect(calls).toEqual(["early"]);
    keydown(A);
    expect(calls).toEqual(["early", "early", "late"]);
    detachEarly();
    detachLate();
  });

  test("detach is idempotent and never removes a listener that others still need", () => {
    const detachOne = attachDispatcher(() => false);
    const calls: string[] = [];
    const detachTwo = attachDispatcher(() => {
      calls.push("two");
      return false;
    });
    detachOne();
    detachOne();
    keydown(A);
    expect(calls).toEqual(["two"]);
    detachTwo();
    detachTwo();
    keydown(A);
    expect(calls).toEqual(["two"]);
  });
});

describe("what the real listener does with an event", () => {
  test("an event already defaultPrevented is skipped by every registry", () => {
    const calls: string[] = [];
    const registry = make();
    registry.register("a", () => calls.push("a"));
    const handled = (event: Event) => event.preventDefault();
    document.body.addEventListener("keydown", handled);
    const event = keydown(A);
    document.body.removeEventListener("keydown", handled);
    expect(event.defaultPrevented).toBe(true);
    expect(calls).toEqual([]);
  });

  test("a matched shortcut calls preventDefault by default and not when preventDefault is false", () => {
    const registry = make();
    registry.register("a", noop);
    registry.register("b", noop, { preventDefault: false });
    expect(keydown(A).defaultPrevented).toBe(true);
    expect(keydown({ key: "b", code: "KeyB" }).defaultPrevented).toBe(false);
  });

  test("a key that matches nothing is left alone", () => {
    const registry = make();
    registry.register("a", noop);
    expect(keydown({ key: "q", code: "KeyQ" }).defaultPrevented).toBe(false);
  });

  test("a held key is consumed with preventDefault and the handler does not run again", () => {
    const calls: string[] = [];
    const registry = make();
    registry.register("a", () => calls.push("a"));
    expect(keydown(A).defaultPrevented).toBe(true);
    const held = keydown({ ...A, repeat: true });
    expect(held.defaultPrevented).toBe(true);
    expect(calls).toEqual(["a"]);
  });

  test("a held key runs the handler again with allowRepeat", () => {
    const calls: string[] = [];
    const registry = make();
    registry.register("a", () => calls.push("a"), { allowRepeat: true });
    keydown(A);
    keydown({ ...A, repeat: true });
    expect(calls).toEqual(["a", "a"]);
  });

  test("stopPropagation on the body keeps the event from the listener", () => {
    const calls: string[] = [];
    const registry = make();
    registry.register("a", () => calls.push("a"));
    const stop = (event: Event) => event.stopPropagation();
    document.body.addEventListener("keydown", stop);
    const event = keydown(A);
    document.body.removeEventListener("keydown", stop);
    expect(calls).toEqual([]);
    expect(event.defaultPrevented).toBe(false);
  });

  test("an event dispatched on document itself reaches the registries", () => {
    const calls: string[] = [];
    const registry = make();
    registry.register("a", () => calls.push("a"));
    keydown(A, document);
    expect(calls).toEqual(["a"]);
  });

  test("a handler error surfaces from the listener and the registry stays usable", () => {
    const calls: string[] = [];
    const registry = make();
    registry.register("a", () => {
      throw new Error("boom");
    });
    registry.register("b", () => calls.push("b"));
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => {
      errors.push(event.error);
      event.preventDefault();
    };
    window.addEventListener("error", onError);
    // The DOM environment reports a listener error on the console; keep the test output clean.
    const consoleError = spyOn(console, "error").mockImplementation(() => {});
    let thrown: unknown;
    try {
      keydown(A);
    } catch (error) {
      thrown = error;
    }
    window.removeEventListener("error", onError);
    consoleError.mockRestore();
    const surfaced = [thrown, ...errors].filter((error) => error !== undefined);
    expect(surfaced.length).toBeGreaterThan(0);
    expect(String(surfaced[0])).toContain("boom");
    keydown({ key: "b", code: "KeyB" });
    expect(calls).toEqual(["b"]);
    expect(registry.getShortcuts()).toHaveLength(2);
  });
});
