import { describe, expect, test } from "bun:test";
import {
  createMemoryStorage,
  createShortcutRegistry,
  isShortcutParseError,
  type ShortcutEntry,
} from "../../../src/core";
import { make, noop } from "../../helpers/make-registry";
import { press } from "../../helpers/press";

describe("register and unregister", () => {
  test("returns a handle with a monotonic id and lists the entry with defaults applied", () => {
    const registry = make();
    const first = registry.register("mod+k", noop, { label: "Open search" });
    const second = registry.register("escape", noop);
    expect(second.id).toBeGreaterThan(first.id);
    const [entry] = registry.getShortcuts();
    expect(entry).toMatchObject({
      id: first.id,
      keys: "mod+k",
      normalized: "mod+k",
      scope: "global",
      label: "Open search",
      enabled: true,
      matchBy: "key",
      enableInInputs: false,
      ignoreWhenFocusWithin: [],
      preventDefault: true,
      allowRepeat: false,
      order: first.id,
    });
    expect(entry?.parsed.steps).toHaveLength(1);
  });

  test("label is optional: an unlabeled entry is listed with label undefined", () => {
    const registry = make();
    registry.register("a", noop);
    expect(registry.getShortcuts()[0]?.label).toBeUndefined();
  });

  test("unregister removes the entry and is idempotent", () => {
    const registry = make();
    const handle = registry.register("a", noop);
    handle.unregister();
    handle.unregister();
    expect(registry.getShortcuts()).toHaveLength(0);
    expect(registry.dispatch(press("a"))).toBe(false);
  });

  test("an invalid key string throws a ShortcutParseError and leaves nothing behind", () => {
    const registry = make();
    let notified = 0;
    registry.subscribe(() => (notified += 1));
    let caught: unknown;
    try {
      registry.register("mod++k", noop);
    } catch (error) {
      caught = error;
    }
    expect(isShortcutParseError(caught)).toBe(true);
    expect(registry.getShortcuts()).toHaveLength(0);
    expect(notified).toBe(0);
  });

  test("an empty scope id throws and registers nothing", () => {
    const registry = make();
    expect(() => registry.register("a", noop, { scope: "" })).toThrow();
    expect(registry.getShortcuts()).toHaveLength(0);
  });

  test("a handler that is not a function throws", () => {
    const registry = make();
    expect(() => registry.register("a", "nope" as never)).toThrow(TypeError);
    expect(registry.getShortcuts()).toHaveLength(0);
  });

  test("matchBy code on a symbol outside the position table throws at registration", () => {
    const registry = make();
    expect(() => registry.register("?", noop, { matchBy: "code" })).toThrow();
    expect(registry.getShortcuts()).toHaveLength(0);
    expect(() => registry.register("/", noop, { matchBy: "code" })).not.toThrow();
  });

  test("unregistering the winner makes the previous registration win again", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => calls.push("first"));
    const second = registry.register("a", () => calls.push("second"));
    registry.dispatch(press("a"));
    second.unregister();
    registry.dispatch(press("a"));
    expect(calls).toEqual(["second", "first"]);
  });
});

describe("handlers", () => {
  test("receive the event and the winning entry", () => {
    const registry = make();
    let received: unknown[] = [];
    registry.register("a", (...args) => (received = args), { label: "Alpha" });
    const event = press("a");
    registry.dispatch(event);
    expect(received[0]).toBe(event);
    expect((received[1] as ShortcutEntry).label).toBe("Alpha");
  });

  test("a handler may unregister another shortcut and itself during dispatch", () => {
    const registry = make();
    const calls: string[] = [];
    const other = registry.register("b", () => calls.push("other"));
    const self = registry.register("a", () => {
      calls.push("self");
      other.unregister();
      self.unregister();
    });
    expect(registry.dispatch(press("a"))).toBe(true);
    expect(registry.dispatch(press("a"))).toBe(false);
    expect(registry.dispatch(press("b"))).toBe(false);
    expect(calls).toEqual(["self"]);
  });

  test("a handler may register a shortcut and push a scope during dispatch", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => {
      registry.register("b", () => calls.push("b"));
      registry.pushScope("panel");
    });
    registry.dispatch(press("a"));
    expect(registry.getActiveScopes()).toEqual(["panel", "global"]);
    expect(registry.dispatch(press("b"))).toBe(true);
    expect(calls).toEqual(["b"]);
  });

  test("a throwing handler surfaces its error and the registry stays usable", () => {
    const registry = make();
    const calls: string[] = [];
    registry.register("a", () => {
      throw new Error("boom");
    });
    registry.register("b", () => calls.push("b"));
    const event = press("a");
    expect(() => registry.dispatch(event)).toThrow("boom");
    expect(event.preventDefaultCalls).toBe(1);
    expect(registry.dispatch(press("b"))).toBe(true);
    expect(registry.getShortcuts()).toHaveLength(2);
    expect(calls).toEqual(["b"]);
  });
});

describe("getLabel, getPlatform and hintMode", () => {
  test("getLabel applies resolveLabel with the entry and skips unlabeled entries", () => {
    const seen: string[] = [];
    const registry = createShortcutRegistry({
      platform: "other",
      resolveLabel: (label, entry) => {
        seen.push(`${label}#${entry.id}`);
        return label.toUpperCase();
      },
    });
    registry.register("a", noop, { label: "Open search" });
    registry.register("b", noop);
    const [labeled, unlabeled] = registry.getShortcuts() as [ShortcutEntry, ShortcutEntry];
    expect(registry.getLabel(labeled)).toBe("OPEN SEARCH");
    expect(registry.getLabel(unlabeled)).toBeUndefined();
    expect(seen).toEqual(["Open search#1"]);
  });

  test("getLabel is the identity without resolveLabel", () => {
    const registry = make();
    registry.register("a", noop, { label: "Save draft" });
    expect(registry.getLabel(registry.getShortcuts()[0] as ShortcutEntry)).toBe("Save draft");
  });

  test("getPlatform returns the option, or a detected platform", () => {
    expect(createShortcutRegistry({ platform: "mac" }).getPlatform()).toBe("mac");
    expect(createShortcutRegistry({ platform: "other" }).getPlatform()).toBe("other");
    expect(["mac", "other"]).toContain(createShortcutRegistry().getPlatform());
  });

  test("the platform decides how mod matches", () => {
    const mac = createShortcutRegistry({ platform: "mac", warnings: false });
    const other = createShortcutRegistry({ platform: "other", warnings: false });
    mac.register("mod+k", noop);
    other.register("mod+k", noop);
    expect(mac.dispatch(press("k", { metaKey: true }))).toBe(true);
    expect(mac.dispatch(press("k", { ctrlKey: true }))).toBe(false);
    expect(other.dispatch(press("k", { ctrlKey: true }))).toBe(true);
    expect(other.dispatch(press("k", { metaKey: true }))).toBe(false);
  });

  test("hintMode is per registry, with its own options", () => {
    const one = createShortcutRegistry({
      hintMode: { storage: createMemoryStorage(), defaultMode: "inline" },
    });
    const two = createShortcutRegistry({ hintMode: { storage: createMemoryStorage() } });
    expect(one.hintMode.getMode()).toBe("inline");
    expect(two.hintMode.getMode()).toBe("bar");
    one.hintMode.setMode("disabled");
    expect(two.hintMode.getMode()).toBe("bar");
  });
});
