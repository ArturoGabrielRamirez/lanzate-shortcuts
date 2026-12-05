import { describe, expect, test } from "bun:test";
import {
  HINT_MODES,
  createHintModeStore,
  createMemoryStorage,
  isHintMode,
  type HintMode,
  type HintModeStorage,
} from "../../../src/core";

const KEY = "lanzate-shortcuts:hint-mode";

function spyStorage(initial?: unknown, opts: { throwGet?: boolean; throwSet?: boolean } = {}) {
  const data = new Map<string, unknown>();
  if (initial !== undefined) data.set(KEY, initial);
  const calls = { get: 0, set: 0 };
  const storage: HintModeStorage = {
    get(key) {
      calls.get += 1;
      if (opts.throwGet) throw new Error("get failed");
      return (data.get(key) as string | null | undefined) ?? null;
    },
    set(key, value) {
      calls.set += 1;
      if (opts.throwSet) throw new Error("quota");
      data.set(key, value);
    },
  };
  return { storage, data, calls };
}

describe("HINT_MODES and isHintMode", () => {
  test("lists the three modes", () => {
    expect([...HINT_MODES]).toEqual(["bar", "inline", "disabled"]);
  });

  test("accepts only the known modes", () => {
    for (const mode of HINT_MODES) expect(isHintMode(mode)).toBe(true);
    for (const bad of ["", "Bar", "zzz", null, undefined, 1, {}, [], ["bar"]]) {
      expect(isHintMode(bad)).toBe(false);
    }
  });
});

describe("initial state", () => {
  test("starts as bar and never reads storage at creation", () => {
    const { storage, calls } = spyStorage("inline");
    const store = createHintModeStore({ storage });
    expect(store.getMode()).toBe("bar");
    expect(calls.get).toBe(0);
  });

  test("works with no options and does not touch globalThis.localStorage", () => {
    const store = createHintModeStore();
    expect(store.getMode()).toBe("bar");
    expect(store.getServerMode()).toBe("bar");
  });

  test("custom defaultMode is the first state and the server mode", () => {
    const store = createHintModeStore({ storage: createMemoryStorage(), defaultMode: "inline" });
    expect(store.getMode()).toBe("inline");
    expect(store.getServerMode()).toBe("inline");
  });

  test("getServerMode is constant after hydrate and setMode", () => {
    const { storage } = spyStorage("disabled");
    const store = createHintModeStore({ storage });
    store.hydrate();
    expect(store.getMode()).toBe("disabled");
    store.setMode("inline");
    expect(store.getServerMode()).toBe("bar");
  });

  test("defaultMode is not validated (current behavior): an invalid value is returned as is", () => {
    const store = createHintModeStore({
      storage: createMemoryStorage(),
      defaultMode: "zzz" as unknown as HintMode,
    });
    expect(store.getMode() as string).toBe("zzz");
    expect(store.getServerMode() as string).toBe("zzz");
  });
});

describe("hydrate", () => {
  test("applies a stored valid mode and notifies once", () => {
    const { storage } = spyStorage("inline");
    const store = createHintModeStore({ storage });
    let count = 0;
    store.subscribe(() => (count += 1));
    store.hydrate();
    expect(store.getMode()).toBe("inline");
    expect(count).toBe(1);
  });

  test("is idempotent: reads storage once and does not notify again", () => {
    const { storage, data, calls } = spyStorage("inline");
    const store = createHintModeStore({ storage });
    let count = 0;
    store.subscribe(() => (count += 1));
    store.hydrate();
    data.set(KEY, "disabled");
    store.hydrate();
    store.hydrate();
    expect(calls.get).toBe(1);
    expect(count).toBe(1);
    expect(store.getMode()).toBe("inline");
  });

  test("a stored value equal to the default does not notify", () => {
    const { storage } = spyStorage("bar");
    const store = createHintModeStore({ storage });
    let count = 0;
    store.subscribe(() => (count += 1));
    store.hydrate();
    expect(count).toBe(0);
    expect(store.getMode()).toBe("bar");
  });

  test("null (nothing stored) keeps the default without notifying", () => {
    const store = createHintModeStore({ storage: createMemoryStorage() });
    let count = 0;
    store.subscribe(() => (count += 1));
    store.hydrate();
    expect(store.getMode()).toBe("bar");
    expect(count).toBe(0);
  });

  test.each(["zzz", "", "BAR", '"inline"', "{}", "null"])(
    "garbage %j keeps the default",
    (garbage) => {
      const { storage } = spyStorage(garbage);
      const store = createHintModeStore({ storage });
      store.hydrate();
      expect(store.getMode()).toBe("bar");
    },
  );

  test("a non-string value returned by a custom storage keeps the default", () => {
    const storage = { get: () => 42 as unknown as string, set: () => {} };
    const store = createHintModeStore({ storage });
    store.hydrate();
    expect(store.getMode()).toBe("bar");
  });

  test("a throwing get keeps the default and does not propagate", () => {
    const { storage, calls } = spyStorage(undefined, { throwGet: true });
    const store = createHintModeStore({ storage });
    let count = 0;
    store.subscribe(() => (count += 1));
    expect(() => store.hydrate()).not.toThrow();
    store.hydrate();
    expect(store.getMode()).toBe("bar");
    expect(count).toBe(0);
    expect(calls.get).toBe(1);
  });

  test("a stored value differing from a custom default is applied", () => {
    const { storage } = spyStorage("bar");
    const store = createHintModeStore({ storage, defaultMode: "inline" });
    store.hydrate();
    expect(store.getMode()).toBe("bar");
  });
});

describe("setMode", () => {
  test("changes the mode, persists it and notifies", () => {
    const { storage, data } = spyStorage();
    const store = createHintModeStore({ storage });
    let count = 0;
    store.subscribe(() => (count += 1));
    store.setMode("disabled");
    expect(store.getMode()).toBe("disabled");
    expect(data.get(KEY)).toBe("disabled");
    expect(count).toBe(1);
  });

  test("setting the current value writes storage but does not notify", () => {
    const { storage, calls } = spyStorage();
    const store = createHintModeStore({ storage });
    let count = 0;
    store.subscribe(() => (count += 1));
    store.setMode("bar");
    expect(count).toBe(0);
    expect(calls.set).toBe(1);
  });

  test("notifies only on change across a sequence", () => {
    const store = createHintModeStore({ storage: createMemoryStorage() });
    let count = 0;
    store.subscribe(() => (count += 1));
    for (const mode of ["inline", "inline", "disabled", "disabled", "bar"] as const)
      store.setMode(mode);
    expect(count).toBe(3);
  });

  test.each(["zzz", "", null, undefined, 3, "Bar"])(
    "invalid %j throws TypeError and leaves state and storage untouched",
    (bad) => {
      const { storage, data, calls } = spyStorage();
      const store = createHintModeStore({ storage });
      let count = 0;
      store.subscribe(() => (count += 1));
      expect(() => store.setMode(bad as unknown as HintMode)).toThrow(TypeError);
      expect(store.getMode()).toBe("bar");
      expect(calls.set).toBe(0);
      expect(data.has(KEY)).toBe(false);
      expect(count).toBe(0);
    },
  );

  test("before hydrate, prevents a later hydrate from overwriting the choice", () => {
    const { storage, calls } = spyStorage("disabled");
    const store = createHintModeStore({ storage });
    store.setMode("inline");
    store.hydrate();
    expect(store.getMode()).toBe("inline");
    expect(calls.get).toBe(0);
  });

  test("a throwing set is swallowed and the mode stays in memory", () => {
    const { storage } = spyStorage(undefined, { throwSet: true });
    const store = createHintModeStore({ storage });
    let count = 0;
    store.subscribe(() => (count += 1));
    expect(() => store.setMode("inline")).not.toThrow();
    expect(store.getMode()).toBe("inline");
    expect(count).toBe(1);
  });
});

describe("storage and key options", () => {
  test("uses the custom key for read and write", () => {
    const data = new Map<string, string>([["my-key", "inline"]]);
    const storage: HintModeStorage = {
      get: (k) => data.get(k) ?? null,
      set: (k, v) => void data.set(k, v),
    };
    const store = createHintModeStore({ storage, storageKey: "my-key" });
    store.hydrate();
    expect(store.getMode()).toBe("inline");
    store.setMode("disabled");
    expect(data.get("my-key")).toBe("disabled");
    expect(data.has(KEY)).toBe(false);
  });

  test("the default key is used when none is given", () => {
    const { storage, data } = spyStorage();
    createHintModeStore({ storage }).setMode("inline");
    expect(data.get(KEY)).toBe("inline");
  });

  test("two stores with separate storages do not interfere", () => {
    const a = createHintModeStore({ storage: createMemoryStorage() });
    const b = createHintModeStore({ storage: createMemoryStorage() });
    a.setMode("inline");
    expect(b.getMode()).toBe("bar");
  });

  test("a store sharing storage sees the persisted mode after hydrate", () => {
    const storage = createMemoryStorage();
    createHintModeStore({ storage }).setMode("disabled");
    const second = createHintModeStore({ storage });
    expect(second.getMode()).toBe("bar");
    second.hydrate();
    expect(second.getMode()).toBe("disabled");
  });
});

describe("subscribe", () => {
  test("unsubscribe stops notifications and is safe to call twice", () => {
    const store = createHintModeStore({ storage: createMemoryStorage() });
    let count = 0;
    const off = store.subscribe(() => (count += 1));
    store.setMode("inline");
    off();
    off();
    store.setMode("disabled");
    expect(count).toBe(1);
  });

  test("state is already updated when listeners run", () => {
    const store = createHintModeStore({ storage: createMemoryStorage() });
    const seen: HintMode[] = [];
    store.subscribe(() => seen.push(store.getMode()));
    store.setMode("inline");
    expect(seen).toEqual(["inline"]);
  });

  test("a listener unsubscribing itself during notification does not skip others", () => {
    const store = createHintModeStore({ storage: createMemoryStorage() });
    const calls: string[] = [];
    const offA = store.subscribe(() => {
      calls.push("a");
      offA();
    });
    store.subscribe(() => calls.push("b"));
    store.setMode("inline");
    store.setMode("disabled");
    expect(calls).toEqual(["a", "b", "b"]);
  });

  test("a listener unsubscribing a later one during notification still lets the copy run", () => {
    const store = createHintModeStore({ storage: createMemoryStorage() });
    const calls: string[] = [];
    let offB: () => void = () => {};
    store.subscribe(() => {
      calls.push("a");
      offB();
    });
    offB = store.subscribe(() => calls.push("b"));
    store.setMode("inline");
    store.setMode("disabled");
    expect(calls).toEqual(["a", "b", "a"]);
  });

  test("a listener added during notification is not called in that round", () => {
    const store = createHintModeStore({ storage: createMemoryStorage() });
    const calls: string[] = [];
    store.subscribe(() => {
      calls.push("a");
      store.subscribe(() => calls.push("late"));
    });
    store.setMode("inline");
    expect(calls).toEqual(["a"]);
  });

  test("the same function subscribed twice is one registration (Set): first unsubscribe removes it", () => {
    const store = createHintModeStore({ storage: createMemoryStorage() });
    let count = 0;
    const listener = () => void (count += 1);
    const off1 = store.subscribe(listener);
    store.subscribe(listener);
    store.setMode("inline");
    expect(count).toBe(1);
    off1();
    store.setMode("disabled");
    expect(count).toBe(1);
  });

  test("a throwing listener propagates from setMode and stops later listeners (current behavior), state is kept", () => {
    const store = createHintModeStore({ storage: createMemoryStorage() });
    let later = 0;
    store.subscribe(() => {
      throw new Error("boom");
    });
    store.subscribe(() => (later += 1));
    expect(() => store.setMode("inline")).toThrow("boom");
    expect(store.getMode()).toBe("inline");
    expect(later).toBe(0);
  });

  test("hydrate notifies every listener once", () => {
    const { storage } = spyStorage("disabled");
    const store = createHintModeStore({ storage });
    let a = 0;
    let b = 0;
    store.subscribe(() => (a += 1));
    store.subscribe(() => (b += 1));
    store.hydrate();
    expect([a, b]).toEqual([1, 1]);
  });
});
