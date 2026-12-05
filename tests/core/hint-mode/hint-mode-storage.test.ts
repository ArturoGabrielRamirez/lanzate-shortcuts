import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createLocalStorageAdapter, createMemoryStorage } from "../../../src/core";

const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

function stubLocalStorage(value: unknown): void {
  Object.defineProperty(globalThis, "localStorage", { value, configurable: true, writable: true });
}

function stubThrowingGetter(): void {
  Object.defineProperty(globalThis, "localStorage", {
    get() {
      throw new Error("SecurityError");
    },
    configurable: true,
  });
}

function removeLocalStorage(): void {
  Reflect.deleteProperty(globalThis, "localStorage");
}

function fakeStorage(): {
  data: Map<string, string>;
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
} {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem(k, v) {
      data.set(k, v);
    },
  };
}

beforeEach(removeLocalStorage);

afterEach(() => {
  removeLocalStorage();
  if (original) Object.defineProperty(globalThis, "localStorage", original);
});

describe("createLocalStorageAdapter", () => {
  test("creating the adapter does not touch localStorage", () => {
    stubThrowingGetter();
    expect(() => createLocalStorageAdapter()).not.toThrow();
  });

  test("reads and writes the bare string through localStorage", () => {
    const fake = fakeStorage();
    stubLocalStorage(fake);
    const adapter = createLocalStorageAdapter();
    adapter.set("k", "inline");
    expect(fake.data.get("k")).toBe("inline");
    expect(adapter.get("k")).toBe("inline");
  });

  test("returns null for a missing key", () => {
    stubLocalStorage(fakeStorage());
    expect(createLocalStorageAdapter().get("nope")).toBeNull();
  });

  test("localStorage absent: get returns null and set is a no-op", () => {
    const adapter = createLocalStorageAdapter();
    expect(adapter.get("k")).toBeNull();
    expect(() => adapter.set("k", "bar")).not.toThrow();
  });

  test("localStorage undefined or null behaves as absent", () => {
    const adapter = createLocalStorageAdapter();
    stubLocalStorage(undefined);
    expect(adapter.get("k")).toBeNull();
    stubLocalStorage(null);
    expect(adapter.get("k")).toBeNull();
    expect(() => adapter.set("k", "bar")).not.toThrow();
  });

  test("getter that throws: get returns null and set does not throw", () => {
    stubThrowingGetter();
    const adapter = createLocalStorageAdapter();
    expect(adapter.get("k")).toBeNull();
    expect(() => adapter.set("k", "bar")).not.toThrow();
  });

  test("getItem and setItem that throw (quota, private mode) are swallowed", () => {
    stubLocalStorage({
      getItem() {
        throw new Error("denied");
      },
      setItem() {
        throw new DOMException("full", "QuotaExceededError");
      },
    });
    const adapter = createLocalStorageAdapter();
    expect(adapter.get("k")).toBeNull();
    expect(() => adapter.set("k", "bar")).not.toThrow();
  });

  test("localStorage is read on every call, so a later stub is picked up", () => {
    const adapter = createLocalStorageAdapter();
    expect(adapter.get("k")).toBeNull();
    const fake = fakeStorage();
    fake.data.set("k", "disabled");
    stubLocalStorage(fake);
    expect(adapter.get("k")).toBe("disabled");
  });
});

describe("createMemoryStorage", () => {
  test("returns null for an unknown key", () => {
    expect(createMemoryStorage().get("k")).toBeNull();
  });

  test("stores and overwrites values per key", () => {
    const storage = createMemoryStorage();
    storage.set("a", "bar");
    storage.set("b", "inline");
    storage.set("a", "disabled");
    expect(storage.get("a")).toBe("disabled");
    expect(storage.get("b")).toBe("inline");
  });

  test("instances are isolated from each other", () => {
    const first = createMemoryStorage();
    const second = createMemoryStorage();
    first.set("k", "inline");
    expect(second.get("k")).toBeNull();
  });

  test("does not touch globalThis.localStorage", () => {
    const fake = fakeStorage();
    stubLocalStorage(fake);
    createMemoryStorage().set("k", "bar");
    expect(fake.data.size).toBe(0);
  });
});
