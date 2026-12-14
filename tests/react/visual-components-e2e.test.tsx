import { cleanupDom, setupDom } from "../dom";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createShortcutRegistry } from "../../src/core";
import type { HintMode, ShortcutRegistry } from "../../src/core";
import {
  ShortcutBar,
  ShortcutModeCycle,
  ShortcutModeSelect,
  ShortcutModeToggle,
  ShortcutProvider,
  ShortcutTooltip,
  useShortcut,
  WithShortcut,
} from "../../src/react";
import { keydown } from "../helpers/keydown";
import { HINT_KEY, spyHintStorage } from "../helpers/spy-hint-storage";

beforeAll(setupDom);
afterAll(cleanupDom);

const created: ShortcutRegistry[] = [];
afterEach(() => {
  cleanup();
  for (const registry of created.splice(0)) registry.dispose();
});

const MODES = ["bar", "inline", "disabled"] as const;
let fired = 0;

function SaveButton() {
  useShortcut("mod+s", () => void (fired += 1), { label: "Save" });
  return (
    <WithShortcut keys="mod+s">
      <button type="button">Save</button>
    </WithShortcut>
  );
}

/** Everything of the visual layer in one tree, on a registry that starts in `mode` with a spy store. */
function mount(mode: HintMode) {
  fired = 0;
  const spy = spyHintStorage({ initial: mode });
  const registry = createShortcutRegistry({
    platform: "other",
    warnings: false,
    hintMode: { storage: spy.storage },
  });
  created.push(registry);
  const view = render(
    <ShortcutProvider registry={registry}>
      <SaveButton />
      <ShortcutTooltip label="Open file" keys="mod+o">
        <button type="button">Open</button>
      </ShortcutTooltip>
      <ShortcutBar label="Shortcuts" />
      <ShortcutModeToggle aria-label="Hint mode" />
      <ShortcutModeCycle />
      <ShortcutModeSelect aria-label="Hint mode select" />
    </ShortcutProvider>,
  );
  const q = (selector: string) => view.container.querySelector<HTMLElement>(selector);
  return {
    ...spy,
    registry,
    q,
    bar: () => q('[data-slot="bar"]'),
    inlineHint: () => q(".ls-with-shortcut__hint"),
    saveButton: () => q("button") as HTMLElement,
    openButton: () =>
      view.container.querySelectorAll<HTMLElement>(
        '[data-slot="tooltip"] > button',
      )[0] as HTMLElement,
    bubble: () => q('[data-slot="tooltip-content"]') as HTMLElement,
    modes: () => ({
      toggle: q('[data-slot="mode-toggle"]')?.getAttribute("data-active-mode"),
      cycle: q('[data-slot="mode-cycle"]')?.getAttribute("data-active-mode"),
      select: (q('[data-slot="mode-select"]') as HTMLSelectElement | null)?.value,
    }),
  };
}

describe.each(MODES)("everything mounted together in %s mode", (mode) => {
  test("the bar and the inline hint follow the mode", () => {
    const { bar, inlineHint } = mount(mode);
    expect(bar() !== null).toBe(mode === "bar");
    expect(inlineHint() !== null).toBe(mode === "inline");
    if (mode === "bar") {
      expect(bar()?.querySelector('[data-slot="bar-entry-label"]')?.textContent).toBe("Save");
    }
  });

  test("the three mode controls always render and show the current mode", () => {
    const { modes, q } = mount(mode);
    expect(modes()).toEqual({ toggle: mode, cycle: mode, select: mode });
    expect(q('[data-slot="mode-toggle"]')).not.toBeNull();
  });

  test("the tooltip renders and opens on focus, closes on Escape", () => {
    const { openButton, bubble } = mount(mode);
    expect(bubble().hidden).toBe(true);
    act(() => openButton().focus());
    expect(bubble().hidden).toBe(false);
    expect(bubble().querySelector('[data-slot="tooltip-label"]')?.textContent).toBe("Open file");
    act(
      () =>
        void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })),
    );
    expect(bubble().hidden).toBe(true);
  });

  test("the tooltip opens on hover and closes on leave", () => {
    const { q, bubble } = mount(mode);
    const box = q('[data-slot="tooltip"]') as HTMLElement;
    fireEvent.pointerEnter(box, { pointerType: "mouse", bubbles: true });
    expect(bubble().hidden).toBe(false);
    fireEvent.pointerLeave(box, { pointerType: "mouse", bubbles: true });
    expect(bubble().hidden).toBe(true);
  });

  test("a registered shortcut fires with focus on a control", () => {
    const { saveButton, q } = mount(mode);
    act(() => saveButton().focus());
    keydown({ key: "s", code: "KeyS", ctrlKey: true }, saveButton());
    expect(fired).toBe(1);
    const cycle = q('[data-slot="mode-cycle"]') as HTMLElement;
    act(() => cycle.focus());
    keydown({ key: "s", code: "KeyS", ctrlKey: true }, cycle);
    expect(fired).toBe(2);
  });
});

describe("changing the mode through each control", () => {
  test("the toggle updates the bar, the hint, the other controls and the store", () => {
    const { q, bar, inlineHint, modes, data } = mount("bar");
    fireEvent.click(q('[data-option="inline"]') as HTMLElement);
    expect(modes()).toEqual({ toggle: "inline", cycle: "inline", select: "inline" });
    expect(bar()).toBeNull();
    expect(inlineHint()).not.toBeNull();
    expect(data.get(HINT_KEY)).toBe("inline");
    fireEvent.click(q('[data-option="disabled"]') as HTMLElement);
    expect(modes()).toEqual({ toggle: "disabled", cycle: "disabled", select: "disabled" });
    expect(inlineHint()).toBeNull();
    expect(bar()).toBeNull();
    expect(data.get(HINT_KEY)).toBe("disabled");
  });

  test("the cycle walks bar, inline, disabled, bar and the view follows each step", () => {
    const { q, bar, inlineHint, modes, data } = mount("bar");
    const cycle = q('[data-slot="mode-cycle"]') as HTMLElement;
    const seen: string[] = [];
    for (let step = 0; step < 3; step += 1) {
      fireEvent.click(cycle);
      seen.push(
        `${modes().toggle}/${bar() ? "bar" : "-"}/${inlineHint() ? "hint" : "-"}/${data.get(HINT_KEY)}`,
      );
      expect(new Set(Object.values(modes())).size).toBe(1);
    }
    expect(seen).toEqual(["inline/-/hint/inline", "disabled/-/-/disabled", "bar/bar/-/bar"]);
  });

  test("the select updates the bar, the hint, the other controls and the store", () => {
    const { q, bar, inlineHint, modes, data } = mount("disabled");
    const select = q('[data-slot="mode-select"]') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "bar" } });
    expect(modes()).toEqual({ toggle: "bar", cycle: "bar", select: "bar" });
    expect(bar()).not.toBeNull();
    expect(data.get(HINT_KEY)).toBe("bar");
    fireEvent.change(select, { target: { value: "inline" } });
    expect(modes()).toEqual({ toggle: "inline", cycle: "inline", select: "inline" });
    expect(inlineHint()).not.toBeNull();
    expect(bar()).toBeNull();
    expect(data.get(HINT_KEY)).toBe("inline");
  });

  test("the tooltip stays open and the focused control keeps focus while the mode changes", () => {
    const { q, openButton, bubble } = mount("bar");
    act(() => openButton().focus());
    fireEvent.click(q('[data-slot="mode-cycle"]') as HTMLElement);
    expect(bubble().hidden).toBe(false);
    expect(document.activeElement).toBe(openButton());
  });

  test("the shortcut keeps firing across every mode change and the bar lists it again in bar", () => {
    const { q, saveButton, bar } = mount("bar");
    const cycle = q('[data-slot="mode-cycle"]') as HTMLElement;
    for (let step = 0; step < 3; step += 1) {
      fireEvent.click(cycle);
      keydown({ key: "s", code: "KeyS", ctrlKey: true }, saveButton());
    }
    expect(fired).toBe(3);
    expect(bar()).not.toBeNull();
  });
});
