import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { createShortcutRegistry } from "../../../src/core";
import { createCollectingRegistry } from "../../helpers/collecting-registry";
import { press } from "../../helpers/press";

const noop = () => {};

describe("duplicate registrations", () => {
  test("warn once with the exact text naming both entries and ids", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("ctrl+k", noop, { label: "Open search" });
    registry.register("ctrl+k", noop, { label: "Search" });
    expect(warnings).toEqual([
      {
        code: "duplicate-shortcut",
        message:
          '"ctrl+k" in scope "global" is registered twice: "Open search" (#1) and "Search" (#2). The last one registered wins.',
      },
    ]);
  });

  test("entries without a label are named by their keys", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("mod+k", noop);
    registry.register("mod+k", noop, { label: "Search" });
    expect(warnings[0]?.message).toBe(
      '"mod+k" in scope "global" is registered twice: "mod+k" (#1) and "Search" (#2). The last one registered wins.',
    );
  });

  test("the last registered wins", () => {
    const { registry } = createCollectingRegistry();
    const calls: string[] = [];
    registry.register("a", () => calls.push("first"));
    registry.register("a", () => calls.push("second"));
    registry.dispatch(press("a"));
    expect(calls).toEqual(["second"]);
  });

  test("three entries report each pair once", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("a", noop);
    registry.register("a", noop);
    registry.register("a", noop);
    expect(warnings).toHaveLength(3);
  });

  test("the warning is not repeated by disable then re-enable", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("a", noop);
    const second = registry.register("a", noop);
    second.update({ enabled: false });
    second.update({ enabled: true });
    expect(warnings).toHaveLength(1);
  });

  test("a new registration after an unregister is a new pair and warns again", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("a", noop);
    const second = registry.register("a", noop);
    second.unregister();
    registry.register("a", noop);
    expect(warnings).toHaveLength(2);
  });

  test("same key in different scopes is not a conflict", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("a", noop);
    registry.register("a", noop, { scope: "panel" });
    expect(warnings).toHaveLength(0);
  });

  test("a disabled entry never conflicts", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("a", noop);
    registry.register("a", noop, { enabled: false });
    expect(warnings).toHaveLength(0);
  });

  test("a different key or modifier is not a conflict", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("a", noop);
    registry.register("b", noop);
    registry.register("shift+a", noop);
    registry.register("ctrl+a", noop);
    expect(warnings).toHaveLength(0);
  });

  test('"?" and "shift+?" are not reported (different normalized values)', () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("?", noop);
    registry.register("shift+?", noop);
    expect(warnings).toHaveLength(0);
  });
});

describe("platform-resolved signatures", () => {
  test("mod+k equals ctrl+k on other and does not equal meta+k", () => {
    const { registry, warnings } = createCollectingRegistry({ platform: "other" });
    registry.register("mod+k", noop);
    registry.register("meta+k", noop);
    expect(warnings).toHaveLength(0);
    registry.register("ctrl+k", noop);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]?.message).toContain('"ctrl+k" in scope "global"');
  });

  test("mod+k equals meta+k on mac and does not equal ctrl+k", () => {
    const { registry, warnings } = createCollectingRegistry({ platform: "mac" });
    registry.register("mod+k", noop);
    registry.register("ctrl+k", noop);
    expect(warnings).toHaveLength(0);
    registry.register("cmd+k", noop);
    expect(warnings).toHaveLength(1);
  });
});

describe("matchBy in the signature", () => {
  test("key and code entries for the same letter do not warn; the highest order wins", () => {
    const { registry, warnings } = createCollectingRegistry();
    const calls: string[] = [];
    registry.register("k", () => calls.push("key"));
    registry.register("k", () => calls.push("code"), { matchBy: "code" });
    expect(warnings).toHaveLength(0);
    registry.dispatch(press("k"));
    expect(calls).toEqual(["code"]);
  });

  test("two code entries do warn", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("k", noop, { matchBy: "code" });
    registry.register("k", noop, { matchBy: "code" });
    expect(warnings).toHaveLength(1);
  });

  test("update({ matchBy }) that creates a conflict warns once", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("k", noop);
    const code = registry.register("k", noop, { matchBy: "code" });
    expect(warnings).toHaveLength(0);
    code.update({ matchBy: "key" });
    expect(warnings).toHaveLength(1);
    code.update({ matchBy: "code" });
    code.update({ matchBy: "key" });
    expect(warnings).toHaveLength(1);
  });
});

describe("updates that create a conflict", () => {
  test("update({ enabled: true }) warns once", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("a", noop, { label: "One" });
    const second = registry.register("a", noop, { label: "Two", enabled: false });
    expect(warnings).toHaveLength(0);
    second.update({ enabled: true });
    second.update({ label: "Renamed" });
    expect(warnings).toHaveLength(1);
    expect(warnings[0]?.message).toContain('"One" (#1) and "Two" (#2)');
  });

  test("update({ enabled: undefined }) resets to enabled and warns", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("a", noop);
    const second = registry.register("a", noop, { enabled: false });
    second.update({ enabled: undefined });
    expect(warnings).toHaveLength(1);
  });

  test("moving an entry into a scope with the same combination warns", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("a", noop);
    const other = registry.register("a", noop, { scope: "panel" });
    other.update({ scope: "global" });
    expect(warnings).toHaveLength(1);
  });

  test("the older entry becoming enabled is named first", () => {
    const { registry, warnings } = createCollectingRegistry();
    const first = registry.register("a", noop, { label: "Older", enabled: false });
    registry.register("a", noop, { label: "Newer" });
    first.update({ enabled: true });
    expect(warnings[0]?.message).toContain('"Older" (#1) and "Newer" (#2)');
  });
});

describe("the warnings option", () => {
  const originalWarn = console.warn;
  afterEach(() => {
    console.warn = originalWarn;
  });

  test("false is silent", () => {
    const calls: unknown[] = [];
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      onWarning: (warning) => calls.push(warning),
    });
    registry.register("a", noop);
    registry.register("a", noop);
    expect(calls).toHaveLength(0);
  });

  test("true prints through console.warn with the prefix by default", () => {
    const spy = spyOn(console, "warn").mockImplementation(() => {});
    const registry = createShortcutRegistry({ platform: "other", warnings: true });
    registry.register("ctrl+k", noop, { label: "Open search" });
    registry.register("ctrl+k", noop, { label: "Search" });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]?.[0]).toBe(
      '[lanzate-shortcuts] "ctrl+k" in scope "global" is registered twice: "Open search" (#1) and "Search" (#2). The last one registered wins.',
    );
    spy.mockRestore();
  });

  test("true does not print when an onWarning sink is given", () => {
    const spy = spyOn(console, "warn").mockImplementation(() => {});
    const { registry } = createCollectingRegistry();
    registry.register("a", noop);
    registry.register("a", noop);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  test("the sink receives the message without the prefix", () => {
    const { registry, warnings } = createCollectingRegistry();
    registry.register("a", noop);
    registry.register("a", noop);
    expect(warnings[0]?.message.startsWith("[lanzate-shortcuts]")).toBe(false);
  });
});
