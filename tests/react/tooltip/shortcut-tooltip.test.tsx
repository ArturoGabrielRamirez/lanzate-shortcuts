import { cleanupDom, setupDom } from "../../dom";
import { afterAll, afterEach, beforeAll, describe, expect, jest, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { createRef, forwardRef, Fragment, StrictMode } from "react";
import { ShortcutProvider, ShortcutTooltip } from "../../../src/react";
import { ErrorBoundary } from "../../helpers/error-boundary";
import { createRegistryBin } from "../../helpers/registry-bin";

beforeAll(setupDom);
afterAll(cleanupDom);

const bin = createRegistryBin();

afterEach(() => {
  cleanup();
  bin.disposeAll();
  jest.useRealTimers();
});

const wrapper = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-slot="tooltip"]') as HTMLElement;
const bubble = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-slot="tooltip-content"]') as HTMLElement;
const button = (container: HTMLElement) =>
  container.querySelector<HTMLElement>("button") as HTMLElement;
const isOpen = (container: HTMLElement) => !bubble(container).hidden;

const save = <button type="button">Save</button>;

/** `pointerType` reaches React through the pointerover event that fireEvent.pointerEnter also sends. */
const enter = (el: Element, pointerType = "mouse") =>
  fireEvent.pointerEnter(el, { pointerType, bubbles: true });
const leave = (el: Element, pointerType = "mouse") =>
  fireEvent.pointerLeave(el, { pointerType, bubbles: true });

describe("structure and attributes", () => {
  test("closed: wrapper, child first, hidden bubble with role tooltip and the data-* contract", () => {
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save file" keys="mod+s">
        {save}
      </ShortcutTooltip>,
    );
    const box = wrapper(container);
    expect(box.tagName).toBe("SPAN");
    expect(box.className).toBe("ls-tooltip");
    expect(box.getAttribute("data-placement")).toBe("top");
    expect(box.getAttribute("data-state")).toBe("closed");
    expect(box.getAttribute("data-size")).toBe("md");
    expect(box.firstElementChild?.tagName).toBe("BUTTON");
    const tip = bubble(container);
    expect(tip.getAttribute("role")).toBe("tooltip");
    expect(tip.hidden).toBe(true);
    expect(tip.getAttribute("data-placement")).toBe("top");
    expect(tip.className).toBe("ls-tooltip__content");
    expect(tip.querySelector('[data-slot="tooltip-label"]')?.textContent).toBe("Save file");
    expect(tip.querySelector(".ls-tooltip__hint")?.getAttribute("data-slot")).toBe("hint");
  });

  test("the tree is the same open and closed; only hidden and data-state change", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    const normalize = (html: string) =>
      html.replace(/ data-state="(open|closed)"/g, "").replace(/ hidden=""/g, "");
    const closed = container.innerHTML;
    expect(closed).toContain(' hidden=""');
    enter(wrapper(container));
    expect(isOpen(container)).toBe(true);
    expect(wrapper(container).getAttribute("data-state")).toBe("open");
    expect(container.innerHTML).not.toContain(' hidden=""');
    expect(normalize(container.innerHTML)).toBe(normalize(closed));
  });

  test("placement, size and className reach the wrapper, the bubble and the hint", () => {
    const { container } = bin.on(
      "other",
      <ShortcutTooltip
        label="Save"
        keys="mod+s"
        placement="bottom"
        size="sm"
        className="mine other"
      >
        {save}
      </ShortcutTooltip>,
    );
    const box = wrapper(container);
    expect(box.getAttribute("data-placement")).toBe("bottom");
    expect(box.getAttribute("data-size")).toBe("sm");
    expect(box.className).toBe("ls-tooltip ls-tooltip--sm mine other");
    expect(bubble(container).getAttribute("data-placement")).toBe("bottom");
    expect(bubble(container).querySelector(".ls-tooltip__hint")?.getAttribute("data-size")).toBe(
      "sm",
    );
  });

  test("the inner hint is never hidden by screen size and shows keys only", () => {
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save" keys="mod+s">
        {save}
      </ShortcutTooltip>,
    );
    const hint = bubble(container).querySelector(".ls-tooltip__hint");
    expect(hint?.getAttribute("data-hide-below")).toBe("never");
    expect(hint?.querySelector('[data-slot="hint-label"]')).toBeNull();
    expect(hint?.querySelector('[data-slot="keys"]')?.textContent).toBe("Ctrl+S");
  });

  test("a mac registry shows the command sign in the bubble", () => {
    const { container } = bin.on(
      "mac",
      <ShortcutTooltip label="Save" keys="mod+s">
        {save}
      </ShortcutTooltip>,
    );
    expect(bubble(container).querySelector('[data-slot="keys"]')?.textContent).toBe("⌘S");
  });

  test.each([undefined, ""])("keys=%p: label only, no hint and no aria-keyshortcuts", (keys) => {
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save" keys={keys}>
        {save}
      </ShortcutTooltip>,
    );
    expect(bubble(container).querySelector(".ls-tooltip__hint")).toBeNull();
    expect(button(container).hasAttribute("aria-keyshortcuts")).toBe(false);
    expect(button(container).hasAttribute("aria-describedby")).toBe(true);
  });

  test("invalid keys throw (error boundary), as in ShortcutHint", () => {
    const errors: unknown[] = [];
    const original = console.error;
    console.error = () => {};
    try {
      bin.on(
        "other",
        <ErrorBoundary onError={(error) => errors.push(error)}>
          <ShortcutTooltip label="Save" keys="mod+">
            {save}
          </ShortcutTooltip>
        </ErrorBoundary>,
      );
    } finally {
      console.error = original;
    }
    expect(errors).toHaveLength(1);
  });

  test("works in StrictMode", () => {
    const { container } = bin.on(
      "other",
      <StrictMode>
        <ShortcutTooltip label="Save" keys="mod+s">
          {save}
        </ShortcutTooltip>
      </StrictMode>,
    );
    enter(wrapper(container));
    expect(isOpen(container)).toBe(true);
  });
});

describe("aria wiring", () => {
  test("aria-describedby is the bubble id, which exists exactly once, even when closed", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    const id = bubble(container).id;
    expect(id).not.toBe("");
    expect(button(container).getAttribute("aria-describedby")).toBe(id);
    expect(container.querySelectorAll(`[id="${id}"]`)).toHaveLength(1);
  });

  test("aria-keyshortcuts holds the resolved key per platform", () => {
    const keys = "mod+s";
    const other = bin.on(
      "other",
      <ShortcutTooltip label="Save" keys={keys}>
        {save}
      </ShortcutTooltip>,
    );
    expect(button(other.container).getAttribute("aria-keyshortcuts")).toBe("Control+S");
    other.unmount();
    const mac = bin.on(
      "mac",
      <ShortcutTooltip label="Save" keys={keys}>
        {save}
      </ShortcutTooltip>,
    );
    expect(button(mac.container).getAttribute("aria-keyshortcuts")).toBe("Meta+S");
  });

  test("an existing aria-describedby is kept and the id appended", () => {
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save">
        <button type="button" aria-describedby="help other">
          Save
        </button>
      </ShortcutTooltip>,
    );
    expect(button(container).getAttribute("aria-describedby")).toBe(
      `help other ${bubble(container).id}`,
    );
  });

  test("a child that already lists the id does not get it twice, across rerenders", () => {
    const registry = bin.make("other");
    const ui = (describedBy: string) => (
      <ShortcutProvider registry={registry}>
        <ShortcutTooltip label="Save">
          <button type="button" aria-describedby={describedBy}>
            Save
          </button>
        </ShortcutTooltip>
      </ShortcutProvider>
    );
    const view = render(ui("help"));
    const id = bubble(view.container).id;
    view.rerender(ui(`help ${id}`));
    expect(button(view.container).getAttribute("aria-describedby")).toBe(`help ${id}`);
    view.rerender(ui(id));
    expect(button(view.container).getAttribute("aria-describedby")).toBe(id);
    view.rerender(ui("help"));
    expect(button(view.container).getAttribute("aria-describedby")).toBe(`help ${id}`);
  });

  test("a blank aria-describedby is replaced by the id alone", () => {
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save">
        <button type="button" aria-describedby="  ">
          Save
        </button>
      </ShortcutTooltip>,
    );
    expect(button(container).getAttribute("aria-describedby")).toBe(bubble(container).id);
  });

  test("an existing aria-keyshortcuts is not overwritten", () => {
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save" keys="mod+s">
        <button type="button" aria-keyshortcuts="Alt+S">
          Save
        </button>
      </ShortcutTooltip>,
    );
    expect(button(container).getAttribute("aria-keyshortcuts")).toBe("Alt+S");
  });

  test("two tooltips get different ids", () => {
    const { container } = bin.on(
      "other",
      <>
        <ShortcutTooltip label="A">{save}</ShortcutTooltip>
        <ShortcutTooltip label="B">
          <button type="button">B</button>
        </ShortcutTooltip>
      </>,
    );
    const ids = [...container.querySelectorAll('[role="tooltip"]')].map((n) => n.id);
    expect(new Set(ids).size).toBe(2);
    expect(
      [...container.querySelectorAll("button")].map((b) => b.getAttribute("aria-describedby")),
    ).toEqual(ids);
  });

  test("the child's ref is kept", () => {
    const ref = createRef<HTMLButtonElement>();
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save">
        <button type="button" ref={ref}>
          Save
        </button>
      </ShortcutTooltip>,
    );
    expect(ref.current).toBe(button(container) as HTMLButtonElement);
  });

  test("the child's key is kept: a keyed list keeps its nodes across a rerender", () => {
    const registry = bin.make("other");
    const ui = (names: string[]) => (
      <ShortcutProvider registry={registry}>
        {names.map((name) => (
          <ShortcutTooltip key={name} label={name}>
            <button type="button" data-name={name}>
              {name}
            </button>
          </ShortcutTooltip>
        ))}
      </ShortcutProvider>
    );
    const view = render(ui(["a", "b"]));
    const [a, b] = [...view.container.querySelectorAll("button")];
    view.rerender(ui(["b", "a"]));
    const after = [...view.container.querySelectorAll("button")];
    expect(after).toEqual([b as HTMLButtonElement, a as HTMLButtonElement]);
  });

  test("the child keeps its own props and handlers", () => {
    let clicks = 0;
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save">
        <button type="button" data-x="1" onClick={() => (clicks += 1)}>
          Save
        </button>
      </ShortcutTooltip>,
    );
    fireEvent.click(button(container));
    expect(clicks).toBe(1);
    expect(button(container).getAttribute("data-x")).toBe("1");
  });

  test("a forwarding custom component receives both attributes", () => {
    const Forward = forwardRef<HTMLButtonElement, Record<string, unknown>>(
      function Forward(props, ref) {
        return <button type="button" ref={ref} {...props} />;
      },
    );
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save" keys="mod+s">
        <Forward>Go</Forward>
      </ShortcutTooltip>,
    );
    expect(button(container).getAttribute("aria-keyshortcuts")).toBe("Control+S");
    expect(button(container).getAttribute("aria-describedby")).toBe(bubble(container).id);
  });

  test("a custom component that drops unknown props renders and shows the tooltip without the attributes", () => {
    function Plain() {
      return <button type="button">Plain</button>;
    }
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save" keys="mod+s">
        <Plain />
      </ShortcutTooltip>,
    );
    expect(button(container).hasAttribute("aria-describedby")).toBe(false);
    enter(wrapper(container));
    expect(isOpen(container)).toBe(true);
  });

  test("a text child is left alone and does not throw", () => {
    const view = bin.on(
      "other",
      <ShortcutTooltip label="Save" keys="mod+s">
        {"Plain text" as never}
      </ShortcutTooltip>,
    );
    expect(wrapper(view.container).textContent).toContain("Plain text");
    expect(view.container.querySelector("[aria-describedby], [aria-keyshortcuts]")).toBeNull();
  });

  test("a Fragment child gets no attribute on its children and does not throw", () => {
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save" keys="mod+s">
        <Fragment>
          <button type="button">A</button>
          <button type="button">B</button>
        </Fragment>
      </ShortcutTooltip>,
    );
    expect(container.querySelectorAll("button")).toHaveLength(2);
    expect(container.querySelector("[aria-describedby], [aria-keyshortcuts]")).toBeNull();
  });
});

describe("hover", () => {
  test("default delay is 0: pointer enter opens at once and leave closes at once", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    enter(wrapper(container));
    expect(isOpen(container)).toBe(true);
    leave(wrapper(container));
    expect(isOpen(container)).toBe(false);
    expect(wrapper(container).getAttribute("data-state")).toBe("closed");
  });

  test("delay > 0 opens only after the delay", () => {
    jest.useFakeTimers();
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save" delay={300}>
        {save}
      </ShortcutTooltip>,
    );
    enter(wrapper(container));
    expect(isOpen(container)).toBe(false);
    act(() => void jest.advanceTimersByTime(299));
    expect(isOpen(container)).toBe(false);
    act(() => void jest.advanceTimersByTime(1));
    expect(isOpen(container)).toBe(true);
  });

  test("leaving before the delay cancels the open", () => {
    jest.useFakeTimers();
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save" delay={300}>
        {save}
      </ShortcutTooltip>,
    );
    enter(wrapper(container));
    act(() => void jest.advanceTimersByTime(200));
    leave(wrapper(container));
    act(() => void jest.advanceTimersByTime(1000));
    expect(isOpen(container)).toBe(false);
  });

  test("re-entering restarts the delay instead of stacking timers", () => {
    jest.useFakeTimers();
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save" delay={300}>
        {save}
      </ShortcutTooltip>,
    );
    enter(wrapper(container));
    act(() => void jest.advanceTimersByTime(200));
    enter(wrapper(container));
    act(() => void jest.advanceTimersByTime(200));
    expect(isOpen(container)).toBe(false);
    act(() => void jest.advanceTimersByTime(100));
    expect(isOpen(container)).toBe(true);
  });

  test.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])(
    "delay %p opens at once (0, negative or non-finite)",
    (delay) => {
      const { container } = bin.on(
        "other",
        <ShortcutTooltip label="Save" delay={delay}>
          {save}
        </ShortcutTooltip>,
      );
      enter(wrapper(container));
      expect(isOpen(container)).toBe(true);
    },
  );

  test("a touch pointer does not open it, with or without a delay", () => {
    jest.useFakeTimers();
    const { container } = bin.on(
      "other",
      <>
        <ShortcutTooltip label="A">{save}</ShortcutTooltip>
        <ShortcutTooltip label="B" delay={100}>
          <button type="button">B</button>
        </ShortcutTooltip>
      </>,
    );
    for (const box of container.querySelectorAll('[data-slot="tooltip"]')) enter(box, "touch");
    act(() => void jest.advanceTimersByTime(1000));
    for (const tip of container.querySelectorAll('[data-slot="tooltip-content"]')) {
      expect((tip as HTMLElement).hidden).toBe(true);
    }
  });

  test("pen pointers open it like a mouse", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    enter(wrapper(container), "pen");
    expect(isOpen(container)).toBe(true);
  });

  test("the pointer can move onto the bubble: it stays open (the bubble is inside the wrapper)", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    enter(wrapper(container));
    expect(wrapper(container).contains(bubble(container))).toBe(true);
    // Moving between two descendants of the wrapper never fires pointerleave on the wrapper.
    fireEvent.pointerOver(bubble(container), { pointerType: "mouse" });
    expect(isOpen(container)).toBe(true);
  });
});

describe("keyboard focus", () => {
  test("focus opens at once, even with a hover delay, and blur closes at once", () => {
    jest.useFakeTimers();
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save" delay={500}>
        {save}
      </ShortcutTooltip>,
    );
    act(() => button(container).focus());
    expect(isOpen(container)).toBe(true);
    act(() => button(container).blur());
    expect(isOpen(container)).toBe(false);
  });

  test("happy-dom answers :focus-visible as true for a focused element, so focus() opens", () => {
    // Documented: this environment cannot tell a mouse focus from a keyboard focus. The "no" path is covered below
    // by stubbing `matches`.
    document.body.innerHTML = '<button id="probe">x</button>';
    const probe = document.getElementById("probe") as HTMLElement;
    probe.focus();
    expect(probe.matches(":focus-visible")).toBe(true);
    probe.remove();
  });

  test("focus that is not :focus-visible (a mouse click) does not open it", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    const original = Element.prototype.matches;
    Element.prototype.matches = function (this: Element, selector: string) {
      return selector === ":focus-visible" ? false : original.call(this, selector);
    } as typeof Element.prototype.matches;
    try {
      act(() => button(container).focus());
    } finally {
      Element.prototype.matches = original;
    }
    expect(isOpen(container)).toBe(false);
  });

  test("an engine that throws on :focus-visible counts as keyboard focus", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    const original = Element.prototype.matches;
    Element.prototype.matches = function (this: Element, selector: string) {
      if (selector === ":focus-visible") throw new SyntaxError("unsupported selector");
      return original.call(this, selector);
    } as typeof Element.prototype.matches;
    try {
      act(() => button(container).focus());
    } finally {
      Element.prototype.matches = original;
    }
    expect(isOpen(container)).toBe(true);
  });

  test("blur to an element inside the wrapper is ignored", () => {
    const { container } = bin.on(
      "other",
      <ShortcutTooltip label="Save">
        <button type="button">Save</button>
      </ShortcutTooltip>,
    );
    const inner = document.createElement("a");
    inner.href = "#x";
    wrapper(container).appendChild(inner);
    act(() => button(container).focus());
    expect(isOpen(container)).toBe(true);
    fireEvent.blur(button(container), { relatedTarget: inner });
    expect(isOpen(container)).toBe(true);
    fireEvent.blur(button(container), { relatedTarget: document.body });
    expect(isOpen(container)).toBe(false);
  });

  test("blur with no relatedTarget closes it", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    act(() => button(container).focus());
    fireEvent.blur(button(container), { relatedTarget: null });
    expect(isOpen(container)).toBe(false);
  });

  test("hover and focus are independent: leaving while focused keeps it open", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    enter(wrapper(container));
    act(() => button(container).focus());
    leave(wrapper(container));
    expect(isOpen(container)).toBe(true);
    act(() => button(container).blur());
    expect(isOpen(container)).toBe(false);
  });
});

describe("Escape", () => {
  const escape = (init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
      ...init,
    });
    act(() => void document.dispatchEvent(event));
    return event;
  };

  test("closes an open tooltip and does not call preventDefault", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    enter(wrapper(container));
    const event = escape();
    expect(isOpen(container)).toBe(false);
    expect(event.defaultPrevented).toBe(false);
  });

  test("stays dismissed while the pointer is still over it, until the next enter", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    enter(wrapper(container));
    escape();
    expect(isOpen(container)).toBe(false);
    leave(wrapper(container));
    enter(wrapper(container));
    expect(isOpen(container)).toBe(true);
  });

  test("a focused tooltip dismissed by Escape reopens on the next focus", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    act(() => button(container).focus());
    escape();
    expect(isOpen(container)).toBe(false);
    act(() => button(container).blur());
    act(() => button(container).focus());
    expect(isOpen(container)).toBe(true);
  });

  test("other keys do nothing", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    enter(wrapper(container));
    escape({ key: "Enter" });
    escape({ key: "a" });
    expect(isOpen(container)).toBe(true);
  });

  test("the document listener exists only while open", () => {
    const added: string[] = [];
    const removed: string[] = [];
    const add = document.addEventListener;
    const remove = document.removeEventListener;
    document.addEventListener = ((type: string, ...rest: unknown[]) => {
      added.push(type);
      return (add as (...a: unknown[]) => void).call(document, type, ...rest);
    }) as typeof document.addEventListener;
    document.removeEventListener = ((type: string, ...rest: unknown[]) => {
      removed.push(type);
      return (remove as (...a: unknown[]) => void).call(document, type, ...rest);
    }) as typeof document.removeEventListener;
    try {
      const { container, unmount } = bin.on(
        "other",
        <ShortcutTooltip label="Save">{save}</ShortcutTooltip>,
      );
      expect(added.filter((t) => t === "keydown")).toHaveLength(0);
      enter(wrapper(container));
      expect(added.filter((t) => t === "keydown")).toHaveLength(1);
      leave(wrapper(container));
      expect(removed.filter((t) => t === "keydown")).toHaveLength(1);
      enter(wrapper(container));
      unmount();
      expect(added.filter((t) => t === "keydown")).toHaveLength(2);
      expect(removed.filter((t) => t === "keydown")).toHaveLength(2);
    } finally {
      document.addEventListener = add;
      document.removeEventListener = remove;
    }
  });

  test("a tooltip that is closed ignores Escape (no state change, no throw)", () => {
    const { container } = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    expect(() => escape()).not.toThrow();
    enter(wrapper(container));
    expect(isOpen(container)).toBe(true);
  });
});

describe("cleanup", () => {
  test("unmounting with a pending hover timer clears it: nothing fires afterwards", () => {
    jest.useFakeTimers();
    const view = bin.on(
      "other",
      <ShortcutTooltip label="Save" delay={300}>
        {save}
      </ShortcutTooltip>,
    );
    enter(wrapper(view.container));
    expect(jest.getTimerCount()).toBe(1);
    view.unmount();
    expect(jest.getTimerCount()).toBe(0);
  });

  test("unmounting while open removes the document listener: Escape afterwards does nothing", () => {
    const view = bin.on("other", <ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    enter(wrapper(view.container));
    view.unmount();
    expect(() =>
      act(() => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))),
    ).not.toThrow();
    expect(document.body.querySelector('[data-slot="tooltip"]')).toBeNull();
  });
});

describe("independence from the hint mode", () => {
  test.each(["bar", "inline", "disabled"] as const)(
    "%s: hover opens it and the markup is the same",
    (mode) => {
      const { container } = bin.on(
        "other",
        <ShortcutTooltip label="Save" keys="mod+s">
          {save}
        </ShortcutTooltip>,
        mode,
      );
      expect(button(container).getAttribute("aria-describedby")).toBe(bubble(container).id);
      expect(button(container).getAttribute("aria-keyshortcuts")).toBe("Control+S");
      enter(wrapper(container));
      expect(isOpen(container)).toBe(true);
      expect(bubble(container).querySelector('[data-slot="keys"]')?.textContent).toBe("Ctrl+S");
    },
  );

  test("switching the mode while open changes nothing", () => {
    const registry = bin.make("other", "bar");
    const view = render(
      <ShortcutProvider registry={registry}>
        <ShortcutTooltip label="Save" keys="mod+s">
          {save}
        </ShortcutTooltip>
      </ShortcutProvider>,
    );
    enter(wrapper(view.container));
    const before = view.container.innerHTML;
    for (const mode of ["inline", "disabled", "bar"] as const) {
      act(() => registry.hintMode.setMode(mode));
      expect(view.container.innerHTML).toBe(before);
    }
  });

  test("renders with no provider", () => {
    const { container } = render(<ShortcutTooltip label="Save">{save}</ShortcutTooltip>);
    enter(wrapper(container));
    expect(isOpen(container)).toBe(true);
  });
});
