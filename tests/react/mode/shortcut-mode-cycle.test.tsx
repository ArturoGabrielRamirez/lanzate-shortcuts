import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { cleanupDom, setupDom } from "../../dom";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import type { ReactNode } from "react";
import { createShortcutRegistry } from "../../../src/core";
import type { HintMode, ShortcutRegistry } from "../../../src/core";
import { ShortcutBar, ShortcutModeCycle, ShortcutProvider } from "../../../src/react";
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

const cycle = (container: HTMLElement) =>
  container.querySelector<HTMLButtonElement>('[data-slot="mode-cycle"]') as HTMLButtonElement;
const label = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-slot="mode-cycle-label"]') as HTMLElement;
const iconWrap = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-slot="mode-cycle-icon"]') as HTMLElement;
const LABELS = { bar: "Hints in bar", inline: "Hints inline", disabled: "Hints off" } as const;

describe("ShortcutModeCycle: rendering", () => {
  test.each<HintMode>(["bar", "inline", "disabled"])("renders in %s mode", (mode) => {
    const { container } = setup(<ShortcutModeCycle />, { initial: mode });
    expect(cycle(container)).not.toBeNull();
    expect(cycle(container).getAttribute("data-active-mode")).toBe(mode);
  });

  test("renders next to a ShortcutBar in disabled mode, while the bar renders nothing", () => {
    const { container } = setup(
      <>
        <ShortcutBar label="Keys" />
        <ShortcutModeCycle />
      </>,
      { initial: "disabled" },
    );
    expect(container.querySelector('[data-slot="bar"]')).toBeNull();
    expect(cycle(container)).not.toBeNull();
  });

  test("is one native button with type=button, the slot and the md size by default", () => {
    const { container } = setup(<ShortcutModeCycle />);
    const button = cycle(container);
    expect(button.tagName).toBe("BUTTON");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("data-size")).toBe("md");
    expect(button.className).toBe("ls-cycle");
  });

  test('size="sm" sets data-size and the ls-cycle--sm class', () => {
    const { container } = setup(<ShortcutModeCycle size="sm" />);
    expect(cycle(container).getAttribute("data-size")).toBe("sm");
    expect(cycle(container).className).toBe("ls-cycle ls-cycle--sm");
  });

  test("has no aria-pressed (it is an action, not a toggle state)", () => {
    const { container } = setup(<ShortcutModeCycle />);
    expect(cycle(container).hasAttribute("aria-pressed")).toBe(false);
  });

  test("the icon wrapper is aria-hidden and holds the drawn icon of the current mode", () => {
    const { container, registry } = setup(<ShortcutModeCycle />);
    expect(iconWrap(container).getAttribute("aria-hidden")).toBe("true");
    expect(iconWrap(container).querySelector("svg")?.getAttribute("data-icon")).toBe("bar");
    act(() => registry.hintMode.setMode("inline"));
    expect(iconWrap(container).querySelector("svg")?.getAttribute("data-icon")).toBe("inline");
    act(() => registry.hintMode.setMode("disabled"));
    expect(iconWrap(container).querySelector("svg")?.getAttribute("data-icon")).toBe("disabled");
  });

  test("renders nothing for an empty modes list, and recovers when modes arrive (hook order is stable)", () => {
    const made = makeWith();
    const ui = (modes: readonly HintMode[]) => (
      <ShortcutProvider registry={made.registry}>
        <ShortcutModeCycle modes={modes} />
      </ShortcutProvider>
    );
    const view = render(ui([]));
    expect(view.container.innerHTML).toBe("");
    view.rerender(ui(["bar", "inline"]));
    expect(cycle(view.container)).not.toBeNull();
    view.rerender(ui([]));
    expect(view.container.innerHTML).toBe("");
  });
});

describe("ShortcutModeCycle: accessible name and live label", () => {
  test("the label is visually hidden, polite and atomic, and it is the button text", () => {
    const { container } = setup(<ShortcutModeCycle labels={LABELS} />);
    const live = label(container);
    expect(live.getAttribute("aria-live")).toBe("polite");
    expect(live.getAttribute("aria-atomic")).toBe("true");
    expect(live.className).toBe("ls-cycle__label ls-visually-hidden");
    expect(cycle(container).textContent).toBe("Hints in bar");
  });

  test("labels give the name of the current mode and it follows the mode", () => {
    const { container, registry } = setup(<ShortcutModeCycle labels={LABELS} />);
    act(() => registry.hintMode.setMode("disabled"));
    expect(label(container).textContent).toBe("Hints off");
    expect(cycle(container).textContent).toBe("Hints off");
  });

  test("with no labels the name is the mode id, and a missing entry falls back to the id", () => {
    const { container, registry } = setup(<ShortcutModeCycle labels={{ bar: "Bar" }} />);
    expect(label(container).textContent).toBe("Bar");
    act(() => registry.hintMode.setMode("inline"));
    expect(label(container).textContent).toBe("inline");
  });

  test("the label can be a React node", () => {
    const { container } = setup(<ShortcutModeCycle labels={{ bar: <em>Bar</em> }} />);
    expect(label(container).querySelector("em")?.textContent).toBe("Bar");
  });

  test("a caller aria-label wins over the live label and the live label stays in the DOM", () => {
    const { container } = setup(<ShortcutModeCycle aria-label="Hint mode" labels={LABELS} />);
    expect(cycle(container).getAttribute("aria-label")).toBe("Hint mode");
    expect(label(container).textContent).toBe("Hints in bar");
  });
});

describe("ShortcutModeCycle: activation", () => {
  test("a click advances bar -> inline -> disabled -> bar and writes the store (uncontrolled)", () => {
    const { container, data, registry } = setup(<ShortcutModeCycle />);
    const seen: HintMode[] = [];
    for (let step = 0; step < 4; step += 1) {
      fireEvent.click(cycle(container));
      seen.push(registry.hintMode.getMode());
      expect(data.get(HINT_KEY)).toBe(registry.hintMode.getMode());
    }
    expect(seen).toEqual(["inline", "disabled", "bar", "inline"]);
    expect(cycle(container).getAttribute("data-active-mode")).toBe("inline");
  });

  test("onChange gets the next mode in uncontrolled use, and the store is written too", () => {
    const seen: HintMode[] = [];
    const { container, data } = setup(<ShortcutModeCycle onChange={(mode) => seen.push(mode)} />);
    fireEvent.click(cycle(container));
    expect(seen).toEqual(["inline"]);
    expect(data.get(HINT_KEY)).toBe("inline");
  });

  test("controlled: onChange runs, the store is not written and the UI keeps the value", () => {
    const seen: HintMode[] = [];
    const { container, data, calls, registry } = setup(
      <ShortcutModeCycle value="bar" onChange={(mode) => seen.push(mode)} />,
    );
    fireEvent.click(cycle(container));
    expect(seen).toEqual(["inline"]);
    expect(calls.set).toBe(0);
    expect(data.has(HINT_KEY)).toBe(false);
    expect(registry.hintMode.getMode()).toBe("bar");
    expect(cycle(container).getAttribute("data-active-mode")).toBe("bar");
  });

  test("controlled by a parent state, each click moves to the next mode", () => {
    function Parent() {
      const [mode, setMode] = useState<HintMode>("disabled");
      return <ShortcutModeCycle value={mode} onChange={setMode} />;
    }
    const { container, calls } = setup(<Parent />);
    fireEvent.click(cycle(container));
    expect(cycle(container).getAttribute("data-active-mode")).toBe("bar");
    fireEvent.click(cycle(container));
    expect(cycle(container).getAttribute("data-active-mode")).toBe("inline");
    expect(calls.set).toBe(0);
  });

  test("modes limits and orders the cycle", () => {
    const { container } = setup(<ShortcutModeCycle modes={["disabled", "bar"]} />, {
      initial: "disabled",
    });
    fireEvent.click(cycle(container));
    expect(cycle(container).getAttribute("data-active-mode")).toBe("bar");
    fireEvent.click(cycle(container));
    expect(cycle(container).getAttribute("data-active-mode")).toBe("disabled");
  });

  test("a mode outside modes goes to the first mode of the list", () => {
    const { container } = setup(<ShortcutModeCycle modes={["inline", "disabled"]} />);
    expect(cycle(container).getAttribute("data-active-mode")).toBe("bar");
    fireEvent.click(cycle(container));
    expect(cycle(container).getAttribute("data-active-mode")).toBe("inline");
  });

  test("a single mode keeps choosing itself and still calls onChange", () => {
    const seen: HintMode[] = [];
    const { container } = setup(
      <ShortcutModeCycle modes={["bar"]} onChange={(mode) => seen.push(mode)} />,
    );
    fireEvent.click(cycle(container));
    fireEvent.click(cycle(container));
    expect(seen).toEqual(["bar", "bar"]);
    expect(cycle(container).getAttribute("data-active-mode")).toBe("bar");
  });

  test("a caller onClick runs first and sees the old mode, then the cycle advances", () => {
    const order: string[] = [];
    const { container } = setup(
      <ShortcutModeCycle
        onClick={(event) =>
          order.push(`click:${event.currentTarget.getAttribute("data-active-mode")}`)
        }
        onChange={(mode) => order.push(`change:${mode}`)}
      />,
    );
    fireEvent.click(cycle(container));
    expect(order).toEqual(["click:bar", "change:inline"]);
  });

  test("preventDefault in the caller onClick skips the cycle", () => {
    const seen: HintMode[] = [];
    const { container, calls } = setup(
      <ShortcutModeCycle
        onClick={(event) => event.preventDefault()}
        onChange={(mode) => seen.push(mode)}
      />,
    );
    fireEvent.click(cycle(container));
    expect(seen).toEqual([]);
    expect(calls.set).toBe(0);
    expect(cycle(container).getAttribute("data-active-mode")).toBe("bar");
  });

  test("a click from disabled brings the hints back in the bar", () => {
    const { container, registry } = setup(
      <>
        <ShortcutBar label="Keys" />
        <ShortcutModeCycle />
      </>,
      { initial: "disabled" },
    );
    registry.register("mod+s", () => {}, { label: "Save" });
    expect(container.querySelector('[data-slot="bar"]')).toBeNull();
    fireEvent.click(cycle(container));
    expect(container.querySelector('[data-slot="bar"]')).not.toBeNull();
  });
});

describe("ShortcutModeCycle: custom icons", () => {
  test("icons replace the drawn icon of the listed modes only", () => {
    const { container, registry } = setup(
      <ShortcutModeCycle icons={{ inline: <b data-testid="mine">I</b> }} />,
    );
    expect(iconWrap(container).querySelector("svg")?.getAttribute("data-icon")).toBe("bar");
    act(() => registry.hintMode.setMode("inline"));
    expect(iconWrap(container).querySelector("svg")).toBeNull();
    expect(iconWrap(container).querySelector('[data-testid="mine"]')?.textContent).toBe("I");
    act(() => registry.hintMode.setMode("disabled"));
    expect(iconWrap(container).querySelector("svg")?.getAttribute("data-icon")).toBe("disabled");
  });

  test("a custom icon is still inside the aria-hidden wrapper", () => {
    const { container } = setup(<ShortcutModeCycle icons={{ bar: <i>x</i> }} />);
    expect(iconWrap(container).getAttribute("aria-hidden")).toBe("true");
    expect(iconWrap(container).querySelector("i")).not.toBeNull();
  });
});

describe("ShortcutModeCycle: keyboard, lifecycle", () => {
  test("it is a native button in the tab order with no key handler of its own", () => {
    const seen: HintMode[] = [];
    const { container } = setup(<ShortcutModeCycle onChange={(mode) => seen.push(mode)} />);
    const button = cycle(container);
    expect(button.hasAttribute("tabindex")).toBe(false);
    expect(button.getAttribute("role")).toBeNull();
    button.focus();
    expect(document.activeElement).toBe(button);
    // happy-dom does not turn Enter or Space into a click: dispatch the click the browser would and check no key is eaten.
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    const space = new KeyboardEvent("keyup", { key: " ", bubbles: true, cancelable: true });
    button.dispatchEvent(enter);
    button.dispatchEvent(space);
    expect(enter.defaultPrevented).toBe(false);
    expect(space.defaultPrevented).toBe(false);
    fireEvent.click(button);
    expect(seen).toEqual(["inline"]);
  });

  test("a registered mod+key shortcut still fires while the button has focus", () => {
    const { container, registry } = setup(<ShortcutModeCycle />);
    let fired = 0;
    registry.register("mod+s", () => (fired += 1));
    cycle(container).focus();
    fireEvent.keyDown(cycle(container), { key: "s", ctrlKey: true, code: "KeyS" });
    expect(fired).toBe(1);
  });

  test("works under StrictMode: one onChange per click", () => {
    const seen: HintMode[] = [];
    const { container } = setup(
      <StrictMode>
        <ShortcutModeCycle onChange={(mode) => seen.push(mode)} />
      </StrictMode>,
    );
    fireEvent.click(cycle(container));
    expect(seen).toEqual(["inline"]);
    expect(cycle(container).getAttribute("data-active-mode")).toBe("inline");
  });

  test("unmounting leaves no listener behind", () => {
    const warn = spyOn(console, "error").mockImplementation(() => {});
    const { registry, unmount } = setup(<ShortcutModeCycle />);
    unmount();
    act(() => registry.hintMode.setMode("inline"));
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  test("a storage that throws on set does not break the click", () => {
    const { container } = setup(<ShortcutModeCycle />, { throwSet: true });
    fireEvent.click(cycle(container));
    expect(cycle(container).getAttribute("data-active-mode")).toBe("inline");
  });
});

describe("ShortcutModeCycle: ref, className and rest props", () => {
  test("forwards the ref to the button", () => {
    const ref = createRef<HTMLButtonElement>();
    const { container } = setup(<ShortcutModeCycle ref={ref} />);
    expect(ref.current).toBe(cycle(container));
  });

  test("merges className after the library classes", () => {
    const { container } = setup(<ShortcutModeCycle size="sm" className="mine" />);
    expect(cycle(container).className).toBe("ls-cycle ls-cycle--sm mine");
  });

  test("passes id, data-* and style, and the disabled attribute", () => {
    const { container } = setup(
      <ShortcutModeCycle id="c" data-testid="x" style={{ marginInlineStart: "4px" }} disabled />,
    );
    const button = cycle(container);
    expect(button.id).toBe("c");
    expect(button.getAttribute("data-testid")).toBe("x");
    expect(button.style.marginInlineStart).toBe("4px");
    expect(button.hasAttribute("disabled")).toBe(true);
  });

  test("the library attributes win over rest props, and type cannot be overridden", () => {
    const rest = { "data-slot": "x", "data-active-mode": "x", "data-size": "x", type: "submit" };
    const { container } = setup(<ShortcutModeCycle {...(rest as object)} />);
    const button = cycle(container);
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("data-active-mode")).toBe("bar");
    expect(button.getAttribute("data-size")).toBe("md");
  });
});
