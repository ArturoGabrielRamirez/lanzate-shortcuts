import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { cleanupDom, setupDom } from "../../dom";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import type { ReactNode } from "react";
import { createShortcutRegistry } from "../../../src/core";
import type { HintMode, ShortcutRegistry } from "../../../src/core";
import { ShortcutBar, ShortcutModeSelect, ShortcutProvider } from "../../../src/react";
import type { ShortcutModeSelectProps } from "../../../src/react";
import { HINT_KEY, spyHintStorage } from "../../helpers/spy-hint-storage";
import type { SpyHintStorageOptions } from "../../helpers/types/spy-hint-storage";

beforeAll(setupDom);
afterAll(cleanupDom);

const created: ShortcutRegistry[] = [];
afterEach(() => {
  cleanup();
  for (const registry of created.splice(0)) registry.dispose();
});

function setup(ui: ReactNode, options: SpyHintStorageOptions = {}) {
  const spy = spyHintStorage(options);
  const registry = createShortcutRegistry({
    platform: "other",
    warnings: false,
    hintMode: { storage: spy.storage },
  });
  created.push(registry);
  const view = render(<ShortcutProvider registry={registry}>{ui}</ShortcutProvider>);
  return { registry, ...spy, ...view };
}

const select = (container: HTMLElement) =>
  container.querySelector<HTMLSelectElement>('[data-slot="mode-select"]') as HTMLSelectElement;
const optionsOf = (container: HTMLElement) => [...select(container).querySelectorAll("option")];
const choose = (container: HTMLElement, value: string) =>
  fireEvent.change(select(container), { target: { value } });
const LABELS = { bar: "In the bar", inline: "Inline", disabled: "Off" } as const;

describe("ShortcutModeSelect: rendering", () => {
  test.each<HintMode>(["bar", "inline", "disabled"])("renders in %s mode", (mode) => {
    const { container } = setup(<ShortcutModeSelect aria-label="Hint mode" />, { initial: mode });
    expect(select(container).tagName).toBe("SELECT");
    expect(select(container).value).toBe(mode);
    expect(select(container).getAttribute("data-active-mode")).toBe(mode);
  });

  test("renders next to a ShortcutBar in disabled mode, while the bar renders nothing", () => {
    const { container } = setup(
      <>
        <ShortcutBar label="Keys" />
        <ShortcutModeSelect />
      </>,
      { initial: "disabled" },
    );
    expect(container.querySelector('[data-slot="bar"]')).toBeNull();
    expect(select(container)).not.toBeNull();
  });

  test("one option per mode, in library order, valued by the mode id", () => {
    const { container } = setup(<ShortcutModeSelect />);
    expect(optionsOf(container).map((node) => node.value)).toEqual(["bar", "inline", "disabled"]);
    expect(select(container).className).toBe("ls-select");
  });

  test("option text is the mode id with no labels, and labels give plain strings", () => {
    const { container } = setup(<ShortcutModeSelect />);
    expect(optionsOf(container).map((node) => node.textContent)).toEqual([
      "bar",
      "inline",
      "disabled",
    ]);
    const labelled = setup(<ShortcutModeSelect labels={{ bar: "In the bar", disabled: "Off" }} />);
    expect(optionsOf(labelled.container).map((node) => node.textContent)).toEqual([
      "In the bar",
      "inline",
      "Off",
    ]);
  });

  test("modes limits and orders the options and removes duplicates", () => {
    const { container } = setup(<ShortcutModeSelect modes={["disabled", "bar", "bar"]} />);
    expect(optionsOf(container).map((node) => node.value)).toEqual(["disabled", "bar"]);
  });

  test("renders nothing for an empty modes list, and recovers when modes arrive", () => {
    const spy = spyHintStorage();
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      hintMode: { storage: spy.storage },
    });
    created.push(registry);
    const ui = (modes: readonly HintMode[]) => (
      <ShortcutProvider registry={registry}>
        <ShortcutModeSelect modes={modes} />
      </ShortcutProvider>
    );
    const view = render(ui([]));
    expect(view.container.innerHTML).toBe("");
    view.rerender(ui(["bar", "inline"]));
    expect(optionsOf(view.container)).toHaveLength(2);
    view.rerender(ui([]));
    expect(view.container.innerHTML).toBe("");
  });
});

describe("ShortcutModeSelect: value and change", () => {
  test("the value follows the store", () => {
    const { container, registry } = setup(<ShortcutModeSelect />);
    expect(select(container).value).toBe("bar");
    act(() => registry.hintMode.setMode("disabled"));
    expect(select(container).value).toBe("disabled");
    expect(select(container).getAttribute("data-active-mode")).toBe("disabled");
  });

  test("a change writes the store (uncontrolled) and onChange receives the mode, not the event", () => {
    const seen: unknown[] = [];
    const { container, data, registry } = setup(
      <ShortcutModeSelect onChange={(mode) => seen.push(mode)} />,
    );
    choose(container, "inline");
    expect(seen).toEqual(["inline"]);
    expect(registry.hintMode.getMode()).toBe("inline");
    expect(data.get(HINT_KEY)).toBe("inline");
    expect(select(container).value).toBe("inline");
  });

  test("controlled: onChange runs, the store is not written and the select keeps the value", () => {
    const seen: HintMode[] = [];
    const { container, data, calls, registry } = setup(
      <ShortcutModeSelect value="bar" onChange={(mode) => seen.push(mode)} />,
    );
    choose(container, "disabled");
    expect(seen).toEqual(["disabled"]);
    expect(calls.set).toBe(0);
    expect(data.has(HINT_KEY)).toBe(false);
    expect(registry.hintMode.getMode()).toBe("bar");
    expect(select(container).value).toBe("bar");
  });

  test("controlled by a parent state, the chosen option becomes the value", () => {
    function Parent() {
      const [mode, setMode] = useState<HintMode>("inline");
      return <ShortcutModeSelect value={mode} onChange={setMode} />;
    }
    const { container, calls } = setup(<Parent />);
    choose(container, "disabled");
    expect(select(container).value).toBe("disabled");
    expect(calls.set).toBe(0);
  });

  test("a foreign value from the DOM is ignored: no onChange, no store write", () => {
    const seen: HintMode[] = [];
    const { container, calls } = setup(<ShortcutModeSelect onChange={(mode) => seen.push(mode)} />);
    const node = select(container);
    const foreign = document.createElement("option");
    foreign.value = "sideways";
    node.appendChild(foreign);
    choose(container, "sideways");
    expect(seen).toEqual([]);
    expect(calls.set).toBe(0);
  });

  test("a change back to the current mode still calls onChange", () => {
    const seen: HintMode[] = [];
    const { container } = setup(<ShortcutModeSelect onChange={(mode) => seen.push(mode)} />);
    choose(container, "bar");
    expect(seen).toEqual(["bar"]);
  });

  test("a change brings the hints back in the bar", () => {
    const { container, registry } = setup(
      <>
        <ShortcutBar label="Keys" />
        <ShortcutModeSelect />
      </>,
      { initial: "disabled" },
    );
    registry.register("mod+s", () => {}, { label: "Save" });
    expect(container.querySelector('[data-slot="bar"]')).toBeNull();
    choose(container, "bar");
    expect(container.querySelector('[data-slot="bar"]')).not.toBeNull();
  });

  test("native size, value and defaultValue are not accepted as props (type level)", () => {
    // @ts-expect-error size is the native row count and is omitted
    const withSize: ShortcutModeSelectProps = { size: 3 };
    // @ts-expect-error value is a HintMode only
    const withValue: ShortcutModeSelectProps = { value: "other" };
    // @ts-expect-error defaultValue is omitted
    const withDefault: ShortcutModeSelectProps = { defaultValue: "bar" };
    expect([withSize, withValue, withDefault]).toHaveLength(3);
  });
});

describe("ShortcutModeSelect: lifecycle, ref and rest props", () => {
  test("works under StrictMode: one onChange per change", () => {
    const seen: HintMode[] = [];
    const { container } = setup(
      <StrictMode>
        <ShortcutModeSelect onChange={(mode) => seen.push(mode)} />
      </StrictMode>,
    );
    choose(container, "inline");
    expect(seen).toEqual(["inline"]);
  });

  test("unmounting leaves no listener behind", () => {
    const warn = spyOn(console, "error").mockImplementation(() => {});
    const { registry, unmount } = setup(<ShortcutModeSelect />);
    unmount();
    act(() => registry.hintMode.setMode("inline"));
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  test("a focused select counts as an input: a shortcut fires only with enableInInputs", () => {
    const { container, registry } = setup(<ShortcutModeSelect />);
    let plain = 0;
    let anywhere = 0;
    registry.register("mod+s", () => (plain += 1));
    registry.register("mod+k", () => (anywhere += 1), { enableInInputs: true });
    select(container).focus();
    fireEvent.keyDown(select(container), { key: "s", ctrlKey: true, code: "KeyS" });
    fireEvent.keyDown(select(container), { key: "k", ctrlKey: true, code: "KeyK" });
    expect(plain).toBe(0);
    expect(anywhere).toBe(1);
  });

  test("forwards the ref to the select", () => {
    const ref = createRef<HTMLSelectElement>();
    const { container } = setup(<ShortcutModeSelect ref={ref} />);
    expect(ref.current).toBe(select(container));
  });

  test("merges className, passes aria-label, id, name and disabled", () => {
    const { container } = setup(
      <ShortcutModeSelect className="mine" aria-label="Hint mode" id="m" name="mode" disabled />,
    );
    const node = select(container);
    expect(node.className).toBe("ls-select mine");
    expect(node.getAttribute("aria-label")).toBe("Hint mode");
    expect(node.id).toBe("m");
    expect(node.getAttribute("name")).toBe("mode");
    expect(node.hasAttribute("disabled")).toBe(true);
  });

  test("a label element names the select", () => {
    const { container } = setup(
      <>
        <label htmlFor="m">Hints</label>
        <ShortcutModeSelect id="m" labels={LABELS} />
      </>,
    );
    expect(container.querySelector("label")?.getAttribute("for")).toBe(select(container).id);
  });

  test("the library attributes win over rest props", () => {
    const rest = { "data-slot": "x", "data-active-mode": "x" };
    const { container } = setup(<ShortcutModeSelect {...rest} />);
    expect(select(container).getAttribute("data-active-mode")).toBe("bar");
  });
});
