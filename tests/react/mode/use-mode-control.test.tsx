import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../../dom";
import { act, cleanup, render } from "@testing-library/react";
import { StrictMode } from "react";
import type { ReactNode } from "react";
import { createShortcutRegistry } from "../../../src/core";
import type { HintMode, ShortcutRegistry } from "../../../src/core";
import * as reactBarrel from "../../../src/react";
import { ShortcutProvider } from "../../../src/react";
import type { UseModeControlOptions } from "../../../src/react/mode/types/use-mode-control-options";
import type { UseModeControlResult } from "../../../src/react/mode/types/use-mode-control-result";
import { ModeControlProbe } from "../../helpers/mode-control-probe";
import { HINT_KEY, spyHintStorage } from "../../helpers/spy-hint-storage";
import type { SpyHintStorageOptions } from "../../helpers/types/spy-hint-storage";

beforeAll(setupDom);
afterAll(cleanupDom);

const created: ShortcutRegistry[] = [];
afterEach(() => {
  cleanup();
  for (const registry of created.splice(0)) registry.dispose();
});

function makeWith(options: SpyHintStorageOptions = {}) {
  const spy = spyHintStorage(options);
  const registry = createShortcutRegistry({
    platform: "other",
    warnings: false,
    hintMode: { storage: spy.storage },
  });
  created.push(registry);
  return { registry, ...spy };
}

function under(registry: ShortcutRegistry, children: ReactNode) {
  return <ShortcutProvider registry={registry}>{children}</ShortcutProvider>;
}

/** Renders the probe and returns a getter for the latest hook result. */
function mount(
  registry: ShortcutRegistry,
  options?: UseModeControlOptions,
  wrap: (ui: ReactNode) => ReactNode = (ui) => ui,
) {
  let latest: UseModeControlResult | undefined;
  const ui = (opts: UseModeControlOptions | undefined) =>
    wrap(under(registry, <ModeControlProbe options={opts} onResult={(r) => (latest = r)} />));
  const view = render(ui(options));
  return {
    view,
    result: () => latest as UseModeControlResult,
    rerender: (next: UseModeControlOptions | undefined) => view.rerender(ui(next) as never),
    text: () => view.container.querySelector("output")?.textContent ?? "",
  };
}

const asMode = (value: string) => value as unknown as HintMode;

describe("useModeControl: resolving modes", () => {
  test("offers the three modes in library order by default", () => {
    const { registry } = makeWith();
    const probe = mount(registry);
    expect(probe.result().modes).toEqual(["bar", "inline", "disabled"]);
  });

  test("keeps the caller's order and subset", () => {
    const { registry } = makeWith();
    const probe = mount(registry, { modes: ["disabled", "bar"] });
    expect(probe.result().modes).toEqual(["disabled", "bar"]);
  });

  test("drops duplicates (first occurrence wins) and ids that are not hint modes", () => {
    const { registry } = makeWith();
    const probe = mount(registry, {
      modes: [asMode("inline"), asMode("nope"), "bar", "inline", asMode(""), "bar"],
    });
    expect(probe.result().modes).toEqual(["inline", "bar"]);
  });

  test("an empty list resolves to an empty list, not to the default", () => {
    const { registry } = makeWith();
    expect(mount(registry, { modes: [] }).result().modes).toEqual([]);
  });

  test("accepts a frozen (readonly) array and does not mutate it", () => {
    const { registry } = makeWith();
    const input = Object.freeze(["inline", "inline", "bar"] as HintMode[]);
    expect(mount(registry, { modes: input }).result().modes).toEqual(["inline", "bar"]);
    expect([...input]).toEqual(["inline", "inline", "bar"]);
  });
});

describe("useModeControl: the current mode", () => {
  test("uncontrolled shows the default mode, then the stored one after mount", () => {
    const { registry } = makeWith({ initial: "inline" });
    const probe = mount(registry);
    expect(probe.text()).toBe("inline");
    expect(probe.result().mode).toBe("inline");
  });

  test("uncontrolled follows the store when something else changes it", () => {
    const { registry } = makeWith();
    const probe = mount(registry);
    expect(probe.text()).toBe("bar");
    act(() => registry.hintMode.setMode("disabled"));
    expect(probe.text()).toBe("disabled");
  });

  test("a controlled value wins over the stored mode", () => {
    const { registry } = makeWith({ initial: "inline" });
    expect(mount(registry, { value: "disabled" }).text()).toBe("disabled");
  });

  test("a controlled value outside modes is kept, not replaced", () => {
    const { registry } = makeWith();
    const probe = mount(registry, { value: "disabled", modes: ["bar", "inline"] });
    expect(probe.result().mode).toBe("disabled");
    expect(probe.result().modes).toEqual(["bar", "inline"]);
  });

  test("value undefined means uncontrolled again, and it switches back and forth", () => {
    const { registry } = makeWith({ initial: "inline" });
    const probe = mount(registry, { value: "disabled" });
    expect(probe.text()).toBe("disabled");
    probe.rerender({ value: undefined });
    expect(probe.text()).toBe("inline");
    probe.rerender({ value: "bar" });
    expect(probe.text()).toBe("bar");
  });
});

describe("useModeControl: select", () => {
  test("uncontrolled writes the persisted store and shows the new mode", () => {
    const { registry, data } = makeWith();
    const probe = mount(registry);
    act(() => probe.result().select("inline"));
    expect(probe.text()).toBe("inline");
    expect(registry.hintMode.getMode()).toBe("inline");
    expect(data.get(HINT_KEY)).toBe("inline");
  });

  test("uncontrolled calls onChange with the chosen mode and still writes the store", () => {
    const { registry, data } = makeWith();
    const seen: HintMode[] = [];
    const probe = mount(registry, { onChange: (mode) => seen.push(mode) });
    act(() => probe.result().select("disabled"));
    expect(seen).toEqual(["disabled"]);
    expect(data.get(HINT_KEY)).toBe("disabled");
  });

  test("controlled calls onChange and never writes the store", () => {
    const { registry, data, calls } = makeWith();
    const seen: HintMode[] = [];
    const probe = mount(registry, { value: "bar", onChange: (mode) => seen.push(mode) });
    act(() => probe.result().select("inline"));
    expect(seen).toEqual(["inline"]);
    expect(calls.set).toBe(0);
    expect(data.has(HINT_KEY)).toBe(false);
    expect(registry.hintMode.getMode()).toBe("bar");
    expect(probe.text()).toBe("bar");
  });

  test("controlled shows the new value only when the parent passes it back", () => {
    const { registry } = makeWith();
    const probe = mount(registry, { value: "bar" });
    act(() => probe.result().select("inline"));
    expect(probe.text()).toBe("bar");
    probe.rerender({ value: "inline" });
    expect(probe.text()).toBe("inline");
  });

  test("works without onChange", () => {
    const { registry } = makeWith();
    const probe = mount(registry);
    expect(() => act(() => probe.result().select("inline"))).not.toThrow();
  });

  test("selecting the current mode still calls onChange", () => {
    const { registry } = makeWith();
    const seen: HintMode[] = [];
    const probe = mount(registry, { onChange: (mode) => seen.push(mode) });
    act(() => probe.result().select("bar"));
    expect(seen).toEqual(["bar"]);
  });
});

describe("useModeControl: next", () => {
  test("moves to the following mode and writes the store when uncontrolled", () => {
    const { registry, data } = makeWith();
    const seen: HintMode[] = [];
    const probe = mount(registry, { onChange: (mode) => seen.push(mode) });
    act(() => probe.result().next());
    expect(probe.text()).toBe("inline");
    expect(data.get(HINT_KEY)).toBe("inline");
    act(() => probe.result().next());
    expect(probe.text()).toBe("disabled");
    expect(seen).toEqual(["inline", "disabled"]);
  });

  test("wraps from the last mode to the first", () => {
    const { registry } = makeWith({ initial: "disabled" });
    const probe = mount(registry);
    expect(probe.text()).toBe("disabled");
    act(() => probe.result().next());
    expect(probe.text()).toBe("bar");
  });

  test("follows the order of modes, not the library order", () => {
    const { registry } = makeWith({ initial: "bar" });
    const probe = mount(registry, { modes: ["disabled", "bar", "inline"] });
    act(() => probe.result().next());
    expect(probe.text()).toBe("inline");
    act(() => probe.result().next());
    expect(probe.text()).toBe("disabled");
  });

  test("goes to the first mode when the current mode is outside modes", () => {
    const { registry } = makeWith({ initial: "disabled" });
    const seen: HintMode[] = [];
    const probe = mount(registry, {
      modes: ["inline", "bar"],
      onChange: (mode) => seen.push(mode),
    });
    act(() => probe.result().next());
    expect(seen).toEqual(["inline"]);
    expect(probe.text()).toBe("inline");
  });

  test("with one mode it selects that mode again (onChange fires, nothing else changes)", () => {
    const { registry } = makeWith();
    const seen: HintMode[] = [];
    const probe = mount(registry, { modes: ["inline"], onChange: (mode) => seen.push(mode) });
    act(() => probe.result().next());
    expect(seen).toEqual(["inline"]);
    act(() => probe.result().next());
    expect(seen).toEqual(["inline", "inline"]);
    expect(probe.text()).toBe("inline");
  });

  test("with one mode equal to the current one it stays on it", () => {
    const { registry } = makeWith({ initial: "inline" });
    const probe = mount(registry, { modes: ["inline"] });
    act(() => probe.result().next());
    expect(probe.text()).toBe("inline");
  });

  test("with an empty modes list it does nothing: no onChange, no store write", () => {
    const { registry, calls } = makeWith();
    const seen: HintMode[] = [];
    const probe = mount(registry, { modes: [], onChange: (mode) => seen.push(mode) });
    act(() => probe.result().next());
    expect(seen).toEqual([]);
    expect(calls.set).toBe(0);
    expect(probe.text()).toBe("bar");
  });

  test("controlled calls onChange with the next mode and never writes the store", () => {
    const { registry, calls } = makeWith();
    const seen: HintMode[] = [];
    const probe = mount(registry, { value: "inline", onChange: (mode) => seen.push(mode) });
    act(() => probe.result().next());
    expect(seen).toEqual(["disabled"]);
    expect(calls.set).toBe(0);
    expect(probe.text()).toBe("inline");
  });

  test("controlled with a value outside modes goes to the first mode", () => {
    const { registry } = makeWith();
    const seen: HintMode[] = [];
    const probe = mount(registry, {
      value: "disabled",
      modes: ["bar", "inline"],
      onChange: (mode) => seen.push(mode),
    });
    act(() => probe.result().next());
    expect(seen).toEqual(["bar"]);
  });
});

describe("useModeControl: environment", () => {
  test("works under StrictMode: one onChange per call, correct mode", () => {
    const { registry } = makeWith();
    const seen: HintMode[] = [];
    const probe = mount(registry, { onChange: (mode) => seen.push(mode) }, (ui) => (
      <StrictMode>{ui}</StrictMode>
    ));
    act(() => probe.result().next());
    expect(seen).toEqual(["inline"]);
    expect(probe.text()).toBe("inline");
  });

  test("keeps the hook order when value flips between controlled and uncontrolled", () => {
    const { registry } = makeWith();
    const probe = mount(registry, { value: "inline" });
    expect(() => {
      probe.rerender({ value: undefined });
      probe.rerender({ value: "disabled" });
    }).not.toThrow();
  });

  test("is private: the barrel does not export it", () => {
    expect("useModeControl" in reactBarrel).toBe(false);
    expect(Object.keys(reactBarrel).filter((name) => /ModeControl/i.test(name))).toEqual([]);
  });

  test("the library registry is untouched after unmount (no listener left behind)", () => {
    const { registry } = makeWith();
    const probe = mount(registry);
    probe.view.unmount();
    expect(() => act(() => registry.hintMode.setMode("inline"))).not.toThrow();
  });
});
