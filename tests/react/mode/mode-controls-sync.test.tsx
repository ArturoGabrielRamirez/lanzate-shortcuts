import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../../dom";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createShortcutRegistry } from "../../../src/core";
import type { ShortcutRegistry } from "../../../src/core";
import {
  ShortcutModeCycle,
  ShortcutModeSelect,
  ShortcutModeToggle,
  ShortcutProvider,
} from "../../../src/react";
import { HINT_KEY, spyHintStorage } from "../../helpers/spy-hint-storage";

beforeAll(setupDom);
afterAll(cleanupDom);

const created: ShortcutRegistry[] = [];
afterEach(() => {
  cleanup();
  for (const registry of created.splice(0)) registry.dispose();
});

function mount() {
  const spy = spyHintStorage();
  const registry = createShortcutRegistry({
    platform: "other",
    warnings: false,
    hintMode: { storage: spy.storage },
  });
  created.push(registry);
  const view = render(
    <ShortcutProvider registry={registry}>
      <ShortcutModeToggle />
      <ShortcutModeCycle />
      <ShortcutModeSelect aria-label="Hint mode" />
    </ShortcutProvider>,
  );
  const q = (selector: string) => view.container.querySelector(selector) as HTMLElement;
  const modes = () => ({
    toggle: q('[data-slot="mode-toggle"]').getAttribute("data-active-mode"),
    cycle: q('[data-slot="mode-cycle"]').getAttribute("data-active-mode"),
    select: (q('[data-slot="mode-select"]') as HTMLSelectElement).value,
  });
  return { ...spy, registry, q, modes };
}

describe("toggle, cycle and select mounted together", () => {
  test("they start in the same mode", () => {
    const { modes } = mount();
    expect(modes()).toEqual({ toggle: "bar", cycle: "bar", select: "bar" });
  });

  test("a toggle click shows in the cycle and the select", () => {
    const { q, modes, data } = mount();
    fireEvent.click(q('[data-option="disabled"]'));
    expect(modes()).toEqual({ toggle: "disabled", cycle: "disabled", select: "disabled" });
    expect(data.get(HINT_KEY)).toBe("disabled");
  });

  test("a cycle click shows in the toggle and the select", () => {
    const { q, modes } = mount();
    fireEvent.click(q('[data-slot="mode-cycle"]'));
    expect(modes()).toEqual({ toggle: "inline", cycle: "inline", select: "inline" });
    expect(q('[data-option="inline"]').getAttribute("aria-pressed")).toBe("true");
  });

  test("a select change shows in the toggle and the cycle", () => {
    const { q, modes } = mount();
    fireEvent.change(q('[data-slot="mode-select"]'), { target: { value: "disabled" } });
    expect(modes()).toEqual({ toggle: "disabled", cycle: "disabled", select: "disabled" });
    expect(q('[data-slot="mode-cycle"]').querySelector("svg")?.getAttribute("data-icon")).toBe(
      "disabled",
    );
  });

  test("a change made on the registry itself reaches all three", () => {
    const { registry, modes } = mount();
    act(() => registry.hintMode.setMode("inline"));
    expect(modes()).toEqual({ toggle: "inline", cycle: "inline", select: "inline" });
  });

  test("a full cycle walk keeps the three in step", () => {
    const { q, modes } = mount();
    const seen: string[] = [];
    for (let step = 0; step < 3; step += 1) {
      fireEvent.click(q('[data-slot="mode-cycle"]'));
      seen.push(modes().toggle ?? "", modes().select);
      expect(new Set(Object.values(modes())).size).toBe(1);
    }
    expect(seen).toEqual(["inline", "inline", "disabled", "disabled", "bar", "bar"]);
  });
});
