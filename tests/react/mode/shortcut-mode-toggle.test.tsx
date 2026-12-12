import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { cleanupDom, setupDom } from "../../dom";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import type { ReactNode } from "react";
import { createShortcutRegistry } from "../../../src/core";
import type { HintMode, ShortcutRegistry } from "../../../src/core";
import { ShortcutBar, ShortcutModeToggle, ShortcutProvider } from "../../../src/react";
import { HINT_KEY, spyHintStorage } from "../../helpers/spy-hint-storage";
import type { SpyHintStorage, SpyHintStorageOptions } from "../../helpers/types/spy-hint-storage";

beforeAll(setupDom);
afterAll(cleanupDom);

const created: ShortcutRegistry[] = [];
afterEach(() => {
  cleanup();
  for (const registry of created.splice(0)) registry.dispose();
});

function makeWith(
  options: SpyHintStorageOptions = {},
  spy: SpyHintStorage = spyHintStorage(options),
) {
  const registry = createShortcutRegistry({
    platform: "other",
    warnings: false,
    hintMode: { storage: spy.storage },
  });
  created.push(registry);
  return { registry, ...spy };
}

function setup(ui: ReactNode, options: SpyHintStorageOptions = {}) {
  const made = makeWith(options);
  const view = render(<ShortcutProvider registry={made.registry}>{ui}</ShortcutProvider>);
  return { ...made, ...view };
}

const toggle = (container: HTMLElement) =>
  container.querySelector<HTMLDivElement>('[data-slot="mode-toggle"]');
const options = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLButtonElement>('[data-slot="mode-toggle-option"]'),
];
const option = (container: HTMLElement, mode: string) =>
  container.querySelector<HTMLButtonElement>(`[data-option="${mode}"]`) as HTMLButtonElement;
const LABELS = { bar: "Bar", inline: "Inline", disabled: "Off" } as const;

describe("ShortcutModeToggle: rendering", () => {
  test.each<HintMode>(["bar", "inline", "disabled"])(
    "renders in %s mode (it is the control that brings the hints back)",
    (mode) => {
      const { container } = setup(<ShortcutModeToggle aria-label="Hint mode" />, { initial: mode });
      expect(toggle(container)).not.toBeNull();
      expect(options(container)).toHaveLength(3);
      expect(toggle(container)?.getAttribute("data-active-mode")).toBe(mode);
    },
  );

  test("renders next to a ShortcutBar in disabled mode, while the bar renders nothing", () => {
    const { container } = setup(
      <>
        <ShortcutBar label="Keys" />
        <ShortcutModeToggle />
      </>,
      { initial: "disabled" },
    );
    expect(container.querySelector('[data-slot="bar"]')).toBeNull();
    expect(toggle(container)).not.toBeNull();
  });

  test("the root is a group with the slot, one native button per mode in library order", () => {
    const { container } = setup(<ShortcutModeToggle />);
    const root = toggle(container);
    expect(root?.tagName).toBe("DIV");
    expect(root?.getAttribute("role")).toBe("group");
    expect(options(container).map((node) => node.tagName)).toEqual(["BUTTON", "BUTTON", "BUTTON"]);
    expect(options(container).map((node) => node.getAttribute("type"))).toEqual([
      "button",
      "button",
      "button",
    ]);
    expect(options(container).map((node) => node.getAttribute("data-option"))).toEqual([
      "bar",
      "inline",
      "disabled",
    ]);
    for (const node of options(container)) {
      expect(node.className).toBe("ls-toggle__option");
      expect(node.hasAttribute("disabled")).toBe(false);
    }
  });

  test("aria-pressed is the string true on the active option and false on the others, never absent", () => {
    const { container } = setup(<ShortcutModeToggle />, { initial: "inline" });
    expect(options(container).map((node) => node.getAttribute("aria-pressed"))).toEqual([
      "false",
      "true",
      "false",
    ]);
  });

  test("data-active is present only on the active option", () => {
    const { container } = setup(<ShortcutModeToggle />, { initial: "inline" });
    expect(options(container).map((node) => node.getAttribute("data-active"))).toEqual([
      null,
      "true",
      null,
    ]);
    expect(container.querySelectorAll("[data-active]")).toHaveLength(1);
  });

  test("data-active-mode follows the active mode", () => {
    const { container, registry } = setup(<ShortcutModeToggle />);
    expect(toggle(container)?.getAttribute("data-active-mode")).toBe("bar");
    act(() => registry.hintMode.setMode("disabled"));
    expect(toggle(container)?.getAttribute("data-active-mode")).toBe("disabled");
    expect(option(container, "disabled").getAttribute("data-active")).toBe("true");
    expect(option(container, "bar").hasAttribute("data-active")).toBe(false);
  });

  test("size defaults to md: data-size md and no sm class", () => {
    const { container } = setup(<ShortcutModeToggle />);
    expect(toggle(container)?.getAttribute("data-size")).toBe("md");
    expect(toggle(container)?.className).toBe("ls-toggle");
  });

  test('size="sm" sets data-size and the ls-toggle--sm class', () => {
    const { container } = setup(<ShortcutModeToggle size="sm" />);
    expect(toggle(container)?.getAttribute("data-size")).toBe("sm");
    expect(toggle(container)?.className).toBe("ls-toggle ls-toggle--sm");
  });

  test("modes limits and orders the options", () => {
    const { container } = setup(<ShortcutModeToggle modes={["disabled", "bar"]} />);
    expect(options(container).map((node) => node.getAttribute("data-option"))).toEqual([
      "disabled",
      "bar",
    ]);
  });

  test("duplicates in modes render one option each", () => {
    const { container } = setup(<ShortcutModeToggle modes={["bar", "bar", "inline"]} />);
    expect(options(container)).toHaveLength(2);
  });

  test("renders nothing for an empty modes list", () => {
    const { container } = setup(<ShortcutModeToggle modes={[]} />);
    expect(toggle(container)).toBeNull();
    expect(container.innerHTML).toBe("");
  });

  test("an empty modes list that later gets modes renders the control (hook order is stable)", () => {
    const made = makeWith();
    const ui = (modes: readonly HintMode[]) => (
      <ShortcutProvider registry={made.registry}>
        <ShortcutModeToggle modes={modes} />
      </ShortcutProvider>
    );
    const view = render(ui([]));
    expect(toggle(view.container)).toBeNull();
    view.rerender(ui(["bar", "inline"]));
    expect(options(view.container)).toHaveLength(2);
    view.rerender(ui([]));
    expect(toggle(view.container)).toBeNull();
  });
});

describe("ShortcutModeToggle: labels", () => {
  test("has no built-in text: each option shows the mode id", () => {
    const { container } = setup(<ShortcutModeToggle />);
    expect(options(container).map((node) => node.textContent)).toEqual([
      "bar",
      "inline",
      "disabled",
    ]);
  });

  test("labels give the text and a missing entry falls back to the mode id", () => {
    const { container } = setup(<ShortcutModeToggle labels={{ bar: "Bar", disabled: "Off" }} />);
    expect(options(container).map((node) => node.textContent)).toEqual(["Bar", "inline", "Off"]);
  });

  test("labels can be React nodes", () => {
    const { container } = setup(
      <ShortcutModeToggle labels={{ ...LABELS, inline: <span data-testid="mark">In</span> }} />,
    );
    expect(option(container, "inline").querySelector("span")?.textContent).toBe("In");
  });

  test("the toggle adds no text of its own around the options", () => {
    const { container } = setup(<ShortcutModeToggle labels={LABELS} />);
    expect(toggle(container)?.textContent).toBe("BarInlineOff");
  });
});

describe("ShortcutModeToggle: activation", () => {
  test("a click on an option writes the persisted store (uncontrolled)", () => {
    const { container, data, registry } = setup(<ShortcutModeToggle />);
    fireEvent.click(option(container, "inline"));
    expect(registry.hintMode.getMode()).toBe("inline");
    expect(data.get(HINT_KEY)).toBe("inline");
    expect(option(container, "inline").getAttribute("aria-pressed")).toBe("true");
    expect(option(container, "bar").getAttribute("aria-pressed")).toBe("false");
  });

  test("a click on the active option keeps it selected and still calls onChange", () => {
    const seen: HintMode[] = [];
    const { container } = setup(<ShortcutModeToggle onChange={(mode) => seen.push(mode)} />);
    fireEvent.click(option(container, "bar"));
    expect(seen).toEqual(["bar"]);
    expect(option(container, "bar").getAttribute("aria-pressed")).toBe("true");
  });

  test("uncontrolled onChange is called with the chosen mode and the store is written too", () => {
    const seen: HintMode[] = [];
    const { container, data } = setup(<ShortcutModeToggle onChange={(mode) => seen.push(mode)} />);
    fireEvent.click(option(container, "disabled"));
    expect(seen).toEqual(["disabled"]);
    expect(data.get(HINT_KEY)).toBe("disabled");
  });

  test("controlled: onChange is called, the store is not written, and the UI keeps the value", () => {
    const seen: HintMode[] = [];
    const { container, data, calls, registry } = setup(
      <ShortcutModeToggle value="bar" onChange={(mode) => seen.push(mode)} />,
    );
    fireEvent.click(option(container, "inline"));
    expect(seen).toEqual(["inline"]);
    expect(calls.set).toBe(0);
    expect(data.has(HINT_KEY)).toBe(false);
    expect(registry.hintMode.getMode()).toBe("bar");
    expect(toggle(container)?.getAttribute("data-active-mode")).toBe("bar");
    expect(option(container, "bar").getAttribute("aria-pressed")).toBe("true");
  });

  test("controlled by a parent state, the clicked option becomes active", () => {
    function Parent() {
      const [mode, setMode] = useState<HintMode>("inline");
      return <ShortcutModeToggle value={mode} onChange={setMode} />;
    }
    const { container, calls } = setup(<Parent />);
    expect(toggle(container)?.getAttribute("data-active-mode")).toBe("inline");
    fireEvent.click(option(container, "disabled"));
    expect(toggle(container)?.getAttribute("data-active-mode")).toBe("disabled");
    expect(calls.set).toBe(0);
  });

  test("a controlled value outside modes shows no active option and no pressed button", () => {
    const { container } = setup(<ShortcutModeToggle value="disabled" modes={["bar", "inline"]} />);
    expect(toggle(container)?.getAttribute("data-active-mode")).toBe("disabled");
    expect(container.querySelectorAll("[data-active]")).toHaveLength(0);
    expect(options(container).map((node) => node.getAttribute("aria-pressed"))).toEqual([
      "false",
      "false",
    ]);
  });

  test("two toggles on one registry stay in sync", () => {
    const { container } = setup(
      <>
        <ShortcutModeToggle />
        <ShortcutModeToggle size="sm" />
      </>,
    );
    const roots = container.querySelectorAll('[data-slot="mode-toggle"]');
    fireEvent.click(roots[1]?.querySelector('[data-option="disabled"]') as HTMLElement);
    expect(roots[0]?.getAttribute("data-active-mode")).toBe("disabled");
    expect(roots[1]?.getAttribute("data-active-mode")).toBe("disabled");
  });

  test("a toggle brings the hints back: the bar shows again after choosing bar from disabled", () => {
    const { container, registry } = setup(
      <>
        <ShortcutBar label="Keys" />
        <ShortcutModeToggle />
      </>,
      { initial: "disabled" },
    );
    registry.register("mod+s", () => {}, { label: "Save" });
    expect(container.querySelector('[data-slot="bar"]')).toBeNull();
    fireEvent.click(option(container, "bar"));
    expect(container.querySelector('[data-slot="bar"]')).not.toBeNull();
  });

  test("the options are native buttons in the tab order with no roving tabindex or key handler", () => {
    const { container } = setup(<ShortcutModeToggle />);
    for (const node of options(container)) {
      expect(node.hasAttribute("tabindex")).toBe(false);
      expect(node.getAttribute("role")).toBeNull();
    }
    option(container, "inline").focus();
    expect(document.activeElement).toBe(option(container, "inline"));
  });

  test("Enter and Space on a native button end in a click: simulated as the browser does", () => {
    // happy-dom does not turn Enter or Space into a click, so the test dispatches the click the browser would
    // dispatch for those keys and asserts that no custom key handler is in the way (the keydown is not prevented).
    const seen: HintMode[] = [];
    const { container } = setup(<ShortcutModeToggle onChange={(mode) => seen.push(mode)} />);
    const target = option(container, "inline");
    target.focus();
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    const space = new KeyboardEvent("keyup", { key: " ", bubbles: true, cancelable: true });
    target.dispatchEvent(enter);
    target.dispatchEvent(space);
    expect(enter.defaultPrevented).toBe(false);
    expect(space.defaultPrevented).toBe(false);
    fireEvent.click(target);
    expect(seen).toEqual(["inline"]);
  });

  test("a registered mod+key shortcut still fires while the focus is on an option (no key capture)", () => {
    const { container, registry } = setup(<ShortcutModeToggle />);
    let fired = 0;
    registry.register("mod+s", () => (fired += 1));
    option(container, "bar").focus();
    fireEvent.keyDown(option(container, "bar"), { key: "s", ctrlKey: true, code: "KeyS" });
    expect(fired).toBe(1);
  });
});

describe("ShortcutModeToggle: persistence and lifecycle", () => {
  test("the chosen mode survives a remount with the same storage", () => {
    const spy = spyHintStorage();
    const first = makeWith({}, spy);
    const view = render(
      <ShortcutProvider registry={first.registry}>
        <ShortcutModeToggle />
      </ShortcutProvider>,
    );
    fireEvent.click(option(view.container, "disabled"));
    view.unmount();
    const second = makeWith({}, spy);
    const again = render(
      <ShortcutProvider registry={second.registry}>
        <ShortcutModeToggle />
      </ShortcutProvider>,
    );
    expect(toggle(again.container)?.getAttribute("data-active-mode")).toBe("disabled");
    expect(option(again.container, "disabled").getAttribute("aria-pressed")).toBe("true");
  });

  test("a storage that throws on set does not break the click: the mode still changes in memory", () => {
    const { container } = setup(<ShortcutModeToggle />, { throwSet: true });
    fireEvent.click(option(container, "inline"));
    expect(toggle(container)?.getAttribute("data-active-mode")).toBe("inline");
  });

  test("works under StrictMode: one onChange per click and the right mode", () => {
    const seen: HintMode[] = [];
    const { container } = setup(
      <StrictMode>
        <ShortcutModeToggle onChange={(mode) => seen.push(mode)} />
      </StrictMode>,
    );
    fireEvent.click(option(container, "inline"));
    expect(seen).toEqual(["inline"]);
    expect(toggle(container)?.getAttribute("data-active-mode")).toBe("inline");
  });

  test("unmounting leaves no listener behind: later store changes do not warn or throw", () => {
    const warn = spyOn(console, "error").mockImplementation(() => {});
    const { registry, unmount } = setup(<ShortcutModeToggle />);
    unmount();
    act(() => registry.hintMode.setMode("inline"));
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("ShortcutModeToggle: ref, className and rest props", () => {
  test("forwards the ref to the root div", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = setup(<ShortcutModeToggle ref={ref} />);
    expect(ref.current).toBe(toggle(container));
  });

  test("merges className after the library classes", () => {
    const { container } = setup(<ShortcutModeToggle size="sm" className="mine" />);
    expect(toggle(container)?.className).toBe("ls-toggle ls-toggle--sm mine");
  });

  test("passes aria-label, id, data-* and style to the root", () => {
    const { container } = setup(
      <ShortcutModeToggle
        aria-label="Hint mode"
        id="mode"
        data-testid="x"
        style={{ marginInlineStart: "4px" }}
      />,
    );
    const root = toggle(container);
    expect(root?.getAttribute("aria-label")).toBe("Hint mode");
    expect(root?.id).toBe("mode");
    expect(root?.getAttribute("data-testid")).toBe("x");
    expect(root?.style.marginInlineStart).toBe("4px");
  });

  test("aria-labelledby names the group from another element", () => {
    const { container } = setup(
      <>
        <span id="lbl">Hints</span>
        <ShortcutModeToggle aria-labelledby="lbl" />
      </>,
    );
    expect(toggle(container)?.getAttribute("aria-labelledby")).toBe("lbl");
  });

  test("the library attributes win over rest props (role, data-slot, data-active-mode, data-size)", () => {
    const rest = { role: "toolbar", "data-slot": "x", "data-active-mode": "x", "data-size": "x" };
    const { container } = setup(<ShortcutModeToggle {...rest} />);
    const root = toggle(container);
    expect(root?.getAttribute("role")).toBe("group");
    expect(root?.getAttribute("data-active-mode")).toBe("bar");
    expect(root?.getAttribute("data-size")).toBe("md");
  });
});
