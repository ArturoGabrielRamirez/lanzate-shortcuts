import { describe, expect, test } from "bun:test";
import { getDefaultShortcutRegistry } from "../../../src/core";

const KEY = Symbol.for("lanzate-shortcuts/default-registry/v1");

describe("getDefaultShortcutRegistry", () => {
  test("returns the same object on every call", () => {
    const first = getDefaultShortcutRegistry();
    expect(getDefaultShortcutRegistry()).toBe(first);
  });

  test("lives on a versioned Symbol.for key of globalThis, as a locked property", () => {
    const registry = getDefaultShortcutRegistry();
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, KEY);
    expect(descriptor?.value).toBe(registry);
    expect(descriptor?.configurable).toBe(false);
    expect(descriptor?.writable).toBe(false);
    expect(descriptor?.enumerable).toBe(false);
  });

  test("cannot be replaced or deleted", () => {
    getDefaultShortcutRegistry();
    const holder = globalThis as unknown as Record<symbol, unknown>;
    expect(() => {
      holder[KEY] = {};
    }).toThrow();
    expect(() => {
      delete holder[KEY];
    }).toThrow();
  });

  test("is a working registry with default options", () => {
    const registry = getDefaultShortcutRegistry();
    expect(registry.getActiveScopes()).toEqual(["global"]);
    expect(registry.hintMode.getServerMode()).toBe("bar");
  });
});
