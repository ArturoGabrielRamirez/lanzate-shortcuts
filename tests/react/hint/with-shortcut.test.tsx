import { cleanupDom, setupDom } from "../../dom";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createRef, forwardRef, Fragment, StrictMode } from "react";
import type { ReactNode } from "react";
import type { HintMode, ShortcutRegistry } from "../../../src/core";
import { ShortcutProvider, WithShortcut } from "../../../src/react";
import type { WithShortcutPlacement } from "../../../src/react";
import { ErrorBoundary } from "../../helpers/error-boundary";
import { createRegistryBin } from "../../helpers/registry-bin";

beforeAll(setupDom);
afterAll(cleanupDom);

const bin = createRegistryBin();

afterEach(() => {
  cleanup();
  bin.disposeAll();
});

const CORNERS = ["top-start", "top-end", "bottom-start", "bottom-end"] as const;
const MODES = ["bar", "inline", "disabled"] as const;

const hint = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".ls-with-shortcut__hint");
const wrapper = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-slot="with-shortcut"]');
const button = (container: HTMLElement) => container.querySelector<HTMLElement>("button");

function setMode(registry: ShortcutRegistry, mode: HintMode): void {
  act(() => registry.hintMode.setMode(mode));
}

/** innerHTML of the same child rendered with no WithShortcut at all. */
function bareHtml(child: ReactNode): string {
  const view = render(<ShortcutProvider registry={bin.make("other")}>{child}</ShortcutProvider>);
  const html = view.container.innerHTML;
  view.unmount();
  return html;
}

describe("placement end: no trace outside inline", () => {
  test.each(["bar", "disabled"] as const)("%s: the output is exactly the child", (mode) => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">
        <button type="button">Save</button>
      </WithShortcut>,
      mode,
    );
    expect(container.innerHTML).toBe(bareHtml(<button type="button">Save</button>));
    expect(wrapper(container)).toBeNull();
    const el = button(container);
    expect(el?.hasAttribute("aria-keyshortcuts")).toBe(false);
    expect(el?.hasAttribute("aria-describedby")).toBe(false);
    expect(container.querySelector("[id]")).toBeNull();
  });

  test("inline with visible={false}: exactly the child, no attributes", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k" visible={false}>
        <button type="button">Save</button>
      </WithShortcut>,
      "inline",
    );
    expect(container.innerHTML).toBe(bareHtml(<button type="button">Save</button>));
  });

  test("inline: the hint is the sibling right after the child, with no wrapper", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">
        <button type="button">Save</button>
      </WithShortcut>,
      "inline",
    );
    expect(container.children).toHaveLength(2);
    expect(container.firstElementChild?.tagName).toBe("BUTTON");
    const shown = container.children[1];
    expect(shown?.getAttribute("data-slot")).toBe("hint");
    expect(shown?.classList.contains("ls-with-shortcut__hint")).toBe(true);
    expect(shown?.getAttribute("data-placement")).toBe("end");
    expect(shown?.querySelector('[data-slot="keys"]')?.textContent).toBe("Ctrl+K");
    expect(wrapper(container)).toBeNull();
  });

  test("the hint is never aria-hidden", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">
        <button type="button">Save</button>
      </WithShortcut>,
      "inline",
    );
    expect(hint(container)?.hasAttribute("aria-hidden")).toBe(false);
  });

  test("a mac registry shows the command sign", () => {
    const { container } = bin.on(
      "mac",
      <WithShortcut keys="mod+k">
        <button type="button">Save</button>
      </WithShortcut>,
      "inline",
    );
    expect(hint(container)?.querySelector('[data-slot="keys"]')?.textContent).toBe("⌘K");
  });

  test("the mode changing back and forth adds and removes only the hint", () => {
    const registry = bin.make("other");
    const view = render(
      <ShortcutProvider registry={registry}>
        <WithShortcut keys="mod+k">
          <button type="button">Save</button>
        </WithShortcut>
      </ShortcutProvider>,
    );
    const bare = view.container.innerHTML;
    setMode(registry, "inline");
    expect(hint(view.container)).not.toBeNull();
    setMode(registry, "disabled");
    expect(view.container.innerHTML).toBe(bare);
    setMode(registry, "inline");
    setMode(registry, "bar");
    expect(view.container.innerHTML).toBe(bare);
  });
});

describe("appearance, content, size, variant and hideBelow (end)", () => {
  const inline = (ui: ReactNode) => bin.on("other", ui, "inline");

  test("appearance badge renders the single-key badge with the same id and class", () => {
    const { container } = inline(
      <WithShortcut keys="mod+k" appearance="badge">
        <button type="button">Save</button>
      </WithShortcut>,
    );
    const shown = hint(container);
    expect(shown?.getAttribute("data-slot")).toBe("badge");
    expect(shown?.textContent).toBe("K");
    expect(shown?.getAttribute("data-placement")).toBe("end");
    expect(button(container)?.getAttribute("aria-describedby")).toBe(shown?.id ?? "missing");
  });

  test("content label-and-keys shows the label before the keys", () => {
    const { container } = inline(
      <WithShortcut keys="mod+k" label="Save" content="label-and-keys">
        <button type="button">Go</button>
      </WithShortcut>,
    );
    expect(hint(container)?.querySelector('[data-slot="hint-label"]')?.textContent).toBe("Save");
  });

  test("content keys (default) ignores a label", () => {
    const { container } = inline(
      <WithShortcut keys="mod+k" label="Save">
        <button type="button">Go</button>
      </WithShortcut>,
    );
    expect(hint(container)?.querySelector('[data-slot="hint-label"]')).toBeNull();
  });

  test("size and variant reach the hint and the badge", () => {
    const { container } = inline(
      <>
        <WithShortcut keys="mod+k" size="sm" variant="outline">
          <button type="button">A</button>
        </WithShortcut>
        <WithShortcut keys="mod+j" size="sm" variant="outline" appearance="badge">
          <button type="button">B</button>
        </WithShortcut>
      </>,
    );
    const shown = container.querySelectorAll(".ls-with-shortcut__hint");
    expect(shown).toHaveLength(2);
    for (const node of shown) {
      expect(node.getAttribute("data-size")).toBe("sm");
      expect(node.getAttribute("data-variant")).toBe("outline");
    }
  });

  test("hideBelow defaults to touch for the hint, the badge and the corner badge", () => {
    const { container } = inline(
      <>
        <WithShortcut keys="mod+k">
          <button type="button">A</button>
        </WithShortcut>
        <WithShortcut keys="mod+j" appearance="badge">
          <button type="button">B</button>
        </WithShortcut>
        <WithShortcut keys="mod+l" placement="top-end">
          <button type="button">C</button>
        </WithShortcut>
      </>,
    );
    const values = [...container.querySelectorAll(".ls-with-shortcut__hint")].map((node) =>
      node.getAttribute("data-hide-below"),
    );
    expect(values).toEqual(["touch", "touch", "touch"]);
  });

  test("an explicit hideBelow never is passed through", () => {
    const { container } = inline(
      <WithShortcut keys="mod+k" hideBelow="never">
        <button type="button">A</button>
      </WithShortcut>,
    );
    expect(hint(container)?.getAttribute("data-hide-below")).toBe("never");
  });
});

describe("aria-keyshortcuts and aria-describedby", () => {
  const save = <button type="button">Save</button>;

  test("inline: aria-keyshortcuts holds the resolved key, per platform", () => {
    const other = bin.on("other", <WithShortcut keys="mod+k">{save}</WithShortcut>, "inline");
    expect(button(other.container)?.getAttribute("aria-keyshortcuts")).toBe("Control+K");
    other.unmount();
    const mac = bin.on("mac", <WithShortcut keys="mod+k">{save}</WithShortcut>, "inline");
    expect(button(mac.container)?.getAttribute("aria-keyshortcuts")).toBe("Meta+K");
  });

  test("aria-describedby equals the hint id and that id exists exactly once", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">{save}</WithShortcut>,
      "inline",
    );
    const id = hint(container)?.id ?? "";
    expect(id).not.toBe("");
    expect(button(container)?.getAttribute("aria-describedby")).toBe(id);
    expect(container.querySelectorAll(`[id="${id}"]`)).toHaveLength(1);
  });

  test("an existing aria-describedby is kept and the hint id is appended", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">
        <button type="button" aria-describedby="help other">
          Save
        </button>
      </WithShortcut>,
      "inline",
    );
    const id = hint(container)?.id ?? "";
    expect(button(container)?.getAttribute("aria-describedby")).toBe(`help other ${id}`);
  });

  test("a child that already lists the hint id does not get it twice", () => {
    const registry = bin.make("other", "inline");
    const ui = (describedBy: string) => (
      <ShortcutProvider registry={registry}>
        <WithShortcut keys="mod+k">
          <button type="button" aria-describedby={describedBy}>
            Save
          </button>
        </WithShortcut>
      </ShortcutProvider>
    );
    const view = render(ui("help"));
    const id = hint(view.container)?.id ?? "";
    view.rerender(ui(`help ${id}`));
    expect(button(view.container)?.getAttribute("aria-describedby")).toBe(`help ${id}`);
    view.rerender(ui(id));
    expect(button(view.container)?.getAttribute("aria-describedby")).toBe(id);
  });

  test("a blank aria-describedby is replaced by the hint id alone", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">
        <button type="button" aria-describedby="  ">
          Save
        </button>
      </WithShortcut>,
      "inline",
    );
    expect(button(container)?.getAttribute("aria-describedby")).toBe(hint(container)?.id ?? "x");
  });

  test("an existing aria-keyshortcuts is not overwritten", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">
        <button type="button" aria-keyshortcuts="Alt+S">
          Save
        </button>
      </WithShortcut>,
      "inline",
    );
    expect(button(container)?.getAttribute("aria-keyshortcuts")).toBe("Alt+S");
    expect(button(container)?.getAttribute("aria-describedby")).toBe(hint(container)?.id ?? "x");
  });

  test("ariaKeyShortcuts={false} skips both attributes but still shows the hint", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k" ariaKeyShortcuts={false}>
        <button type="button" aria-describedby="help">
          Save
        </button>
      </WithShortcut>,
      "inline",
    );
    expect(hint(container)).not.toBeNull();
    expect(button(container)?.hasAttribute("aria-keyshortcuts")).toBe(false);
    expect(button(container)?.getAttribute("aria-describedby")).toBe("help");
  });

  test.each(["bar", "disabled"] as const)("%s: no attribute and no id in the DOM", (mode) => {
    const { container } = bin.on("other", <WithShortcut keys="mod+k">{save}</WithShortcut>, mode);
    expect(button(container)?.hasAttribute("aria-describedby")).toBe(false);
    expect(button(container)?.hasAttribute("aria-keyshortcuts")).toBe(false);
    expect(container.querySelector("[id]")).toBeNull();
  });

  test("an existing aria-describedby is untouched in bar mode", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">
        <button type="button" aria-describedby="help">
          Save
        </button>
      </WithShortcut>,
      "bar",
    );
    expect(button(container)?.getAttribute("aria-describedby")).toBe("help");
  });

  test("visible={false} in inline mode: no attribute and no id", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k" visible={false}>
        {save}
      </WithShortcut>,
      "inline",
    );
    expect(button(container)?.hasAttribute("aria-describedby")).toBe(false);
    expect(container.querySelector("[id]")).toBeNull();
  });

  test("the attributes are removed again when the mode leaves inline", () => {
    const registry = bin.make("other", "inline");
    const view = render(
      <ShortcutProvider registry={registry}>
        <WithShortcut keys="mod+k">{save}</WithShortcut>
      </ShortcutProvider>,
    );
    expect(button(view.container)?.hasAttribute("aria-describedby")).toBe(true);
    setMode(registry, "disabled");
    expect(button(view.container)?.hasAttribute("aria-describedby")).toBe(false);
    expect(button(view.container)?.hasAttribute("aria-keyshortcuts")).toBe(false);
  });

  test("two WithShortcut in one tree get different ids", () => {
    const { container } = bin.on(
      "other",
      <>
        <WithShortcut keys="mod+k">{save}</WithShortcut>
        <WithShortcut keys="mod+j">
          <button type="button">Other</button>
        </WithShortcut>
      </>,
      "inline",
    );
    const ids = [...container.querySelectorAll(".ls-with-shortcut__hint")].map((n) => n.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    const describedBy = [...container.querySelectorAll("button")].map((b) =>
      b.getAttribute("aria-describedby"),
    );
    expect(describedBy).toEqual(ids);
  });

  test("the child's ref is kept", () => {
    const ref = createRef<HTMLButtonElement>();
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">
        <button type="button" ref={ref}>
          Save
        </button>
      </WithShortcut>,
      "inline",
    );
    expect(ref.current).toBe(button(container) as HTMLButtonElement);
  });

  test("keyed children in a list keep their nodes across a mode change", () => {
    const registry = bin.make("other");
    const view = render(
      <ShortcutProvider registry={registry}>
        {["a", "b"].map((name) => (
          <WithShortcut key={name} keys="mod+k">
            <button type="button" data-name={name}>
              {name}
            </button>
          </WithShortcut>
        ))}
      </ShortcutProvider>,
    );
    const before = [...view.container.querySelectorAll("button")];
    setMode(registry, "inline");
    expect([...view.container.querySelectorAll("button")]).toEqual(before);
  });
});

describe("children that cannot take attributes", () => {
  test("a custom component that drops unknown props still gets a readable hint", () => {
    function Plain() {
      return <button type="button">Plain</button>;
    }
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">
        <Plain />
      </WithShortcut>,
      "inline",
    );
    const shown = hint(container);
    expect(shown).not.toBeNull();
    expect(shown?.hasAttribute("aria-hidden")).toBe(false);
    expect(shown?.querySelector('[data-slot="keys"]')?.textContent).toBe("Ctrl+K");
    expect(button(container)?.hasAttribute("aria-describedby")).toBe(false);
    expect(button(container)?.hasAttribute("aria-keyshortcuts")).toBe(false);
  });

  test("a forwarding custom component receives both attributes", () => {
    const Forward = forwardRef<HTMLButtonElement, Record<string, unknown>>(
      function Forward(props, ref) {
        return <button type="button" ref={ref} {...props} />;
      },
    );
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">
        <Forward>Go</Forward>
      </WithShortcut>,
      "inline",
    );
    expect(button(container)?.getAttribute("aria-keyshortcuts")).toBe("Control+K");
    expect(button(container)?.getAttribute("aria-describedby")).toBe(hint(container)?.id ?? "x");
  });

  test("a text child: hint shown, nothing thrown, no attribute anywhere", () => {
    const { container } = bin.on("other", <WithShortcut keys="mod+k">Save</WithShortcut>, "inline");
    expect(container.textContent).toContain("Save");
    expect(hint(container)).not.toBeNull();
    expect(container.querySelector("[aria-describedby], [aria-keyshortcuts]")).toBeNull();
  });

  test("a number child and a null child do not throw", () => {
    const view = bin.on(
      "other",
      <>
        <WithShortcut keys="mod+k">{42}</WithShortcut>
        <WithShortcut keys="mod+j">{null}</WithShortcut>
      </>,
      "inline",
    );
    expect(view.container.querySelectorAll(".ls-with-shortcut__hint")).toHaveLength(2);
    expect(view.container.querySelector("[aria-describedby]")).toBeNull();
  });

  test("a Fragment child gets no attribute on its children and does not throw", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">
        <Fragment>
          <button type="button">A</button>
          <button type="button">B</button>
        </Fragment>
      </WithShortcut>,
      "inline",
    );
    expect(container.querySelectorAll("button")).toHaveLength(2);
    expect(container.querySelector("[aria-describedby], [aria-keyshortcuts]")).toBeNull();
    expect(hint(container)).not.toBeNull();
  });

  test("an array of children gets no attribute and does not throw", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k">
        {[
          <button key="a" type="button">
            A
          </button>,
          <button key="b" type="button">
            B
          </button>,
        ]}
      </WithShortcut>,
      "inline",
    );
    expect(container.querySelector("[aria-describedby], [aria-keyshortcuts]")).toBeNull();
    expect(hint(container)).not.toBeNull();
  });
});

describe("identity across mode changes (end and every corner)", () => {
  test.each(["end", ...CORNERS] as const)(
    "%s: node, input value and focus survive bar, inline and disabled",
    (placement: WithShortcutPlacement) => {
      const registry = bin.make("other", "bar");
      const view = render(
        <ShortcutProvider registry={registry}>
          <WithShortcut keys="mod+k" placement={placement}>
            <input type="text" defaultValue="" />
          </WithShortcut>
        </ShortcutProvider>,
      );
      const input = view.container.querySelector("input") as HTMLInputElement;
      input.focus();
      input.value = "typed text";
      for (const mode of ["inline", "disabled", "bar", "inline", "bar"] as const) {
        setMode(registry, mode);
        const now = view.container.querySelector("input");
        expect(now).toBe(input);
        expect(now?.value).toBe("typed text");
        expect(document.activeElement).toBe(input);
      }
    },
  );

  test("a child keeps its own DOM state across mode changes", () => {
    const registry = bin.make("other", "bar");
    const view = render(
      <ShortcutProvider registry={registry}>
        <WithShortcut keys="mod+k" placement="top-end">
          <details>
            <summary>More</summary>
            text
          </details>
        </WithShortcut>
      </ShortcutProvider>,
    );
    const details = view.container.querySelector("details") as HTMLDetailsElement;
    details.open = true;
    setMode(registry, "inline");
    expect(view.container.querySelector("details")).toBe(details);
    expect(details.open).toBe(true);
  });
});

describe("corner placements", () => {
  const child = <button type="button">Save</button>;

  test.each(CORNERS)(
    "%s inline: wrapper span, child first, badge with placement and class",
    (corner) => {
      const { container } = bin.on(
        "other",
        <WithShortcut keys="mod+k" placement={corner}>
          {child}
        </WithShortcut>,
        "inline",
      );
      const box = wrapper(container);
      expect(box?.tagName).toBe("SPAN");
      expect(box?.getAttribute("data-placement")).toBe(corner);
      expect(box?.className).toBe("ls-with-shortcut");
      expect(box?.children).toHaveLength(2);
      expect(box?.firstElementChild?.tagName).toBe("BUTTON");
      const badge = box?.lastElementChild;
      expect(badge?.getAttribute("data-slot")).toBe("badge");
      expect(badge?.getAttribute("data-placement")).toBe(corner);
      expect(badge?.classList.contains("ls-with-shortcut__hint")).toBe(true);
      expect(badge?.textContent).toBe("K");
      expect(container.children).toHaveLength(1);
    },
  );

  test.each(CORNERS)(
    "%s: the wrapper stays and the hint is absent in bar and disabled",
    (corner) => {
      for (const mode of ["bar", "disabled"] as const) {
        const { container, unmount } = bin.on(
          "other",
          <WithShortcut keys="mod+k" placement={corner}>
            {child}
          </WithShortcut>,
          mode,
        );
        const box = wrapper(container);
        expect(box).not.toBeNull();
        expect(box?.children).toHaveLength(1);
        expect(hint(container)).toBeNull();
        expect(container.querySelector("[id]")).toBeNull();
        expect(button(container)?.hasAttribute("aria-describedby")).toBe(false);
        expect(button(container)?.hasAttribute("aria-keyshortcuts")).toBe(false);
        unmount();
      }
    },
  );

  test("the inert wrapper has no role, id or aria attribute", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k" placement="bottom-end">
        {child}
      </WithShortcut>,
      "disabled",
    );
    const names = [...(wrapper(container)?.getAttributeNames() ?? [])].sort();
    expect(names).toEqual(["class", "data-placement", "data-slot"]);
  });

  test("visible={false} in inline: wrapper kept, no hint, no attributes", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k" placement="top-start" visible={false}>
        {child}
      </WithShortcut>,
      "inline",
    );
    expect(wrapper(container)).not.toBeNull();
    expect(hint(container)).toBeNull();
    expect(container.querySelector("[id], [aria-describedby], [aria-keyshortcuts]")).toBeNull();
  });

  test("appearance and content are ignored: the badge is always used", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut
        keys="mod+shift+k"
        placement="top-end"
        appearance="hint"
        content="label-and-keys"
        label="Save"
      >
        {child}
      </WithShortcut>,
      "inline",
    );
    const badge = hint(container);
    expect(badge?.getAttribute("data-slot")).toBe("badge");
    expect(badge?.textContent).toBe("K");
    expect(container.querySelector('[data-slot="hint"], [data-slot="hint-label"]')).toBeNull();
  });

  test("badge size, variant and the default touch hide reach the badge", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k" placement="top-end" size="sm" variant="outline">
        {child}
      </WithShortcut>,
      "inline",
    );
    const badge = hint(container);
    expect(badge?.getAttribute("data-size")).toBe("sm");
    expect(badge?.getAttribute("data-variant")).toBe("outline");
    expect(badge?.getAttribute("data-hide-below")).toBe("touch");
  });

  test("on touch only the badge carries data-hide-below; the wrapper and child stay", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k" placement="bottom-end">
        {child}
      </WithShortcut>,
      "inline",
    );
    expect(hint(container)?.getAttribute("data-hide-below")).toBe("touch");
    expect(wrapper(container)?.hasAttribute("data-hide-below")).toBe(false);
    expect(button(container)).not.toBeNull();
  });

  test("wrapperClassName is joined after the library class", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k" placement="top-end" wrapperClassName="mine other">
        {child}
      </WithShortcut>,
      "bar",
    );
    expect(wrapper(container)?.className).toBe("ls-with-shortcut mine other");
  });

  test("wrapperClassName is ignored for end", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k" wrapperClassName="mine">
        {child}
      </WithShortcut>,
      "inline",
    );
    expect(wrapper(container)).toBeNull();
    expect(container.querySelector(".mine")).toBeNull();
  });

  test("aria-keyshortcuts and aria-describedby behave as for end", () => {
    const registry = bin.make("mac", "inline");
    const ui = (aria: boolean) => (
      <ShortcutProvider registry={registry}>
        <WithShortcut keys="mod+k" placement="top-end" ariaKeyShortcuts={aria}>
          <button type="button" aria-describedby="help">
            Save
          </button>
        </WithShortcut>
      </ShortcutProvider>
    );
    const view = render(ui(true));
    const id = hint(view.container)?.id ?? "";
    expect(id).not.toBe("");
    expect(button(view.container)?.getAttribute("aria-keyshortcuts")).toBe("Meta+K");
    expect(button(view.container)?.getAttribute("aria-describedby")).toBe(`help ${id}`);
    view.rerender(ui(false));
    expect(button(view.container)?.hasAttribute("aria-keyshortcuts")).toBe(false);
    expect(button(view.container)?.getAttribute("aria-describedby")).toBe("help");
  });

  test("the badge is named with the full combination", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k" placement="top-end">
        {child}
      </WithShortcut>,
      "inline",
    );
    expect(hint(container)?.getAttribute("aria-label")).toBe("Ctrl + K");
  });

  test("a text child inside a corner wrapper does not throw", () => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k" placement="top-end">
        Save
      </WithShortcut>,
      "inline",
    );
    expect(wrapper(container)?.textContent).toContain("Save");
    expect(container.querySelector("[aria-describedby]")).toBeNull();
  });

  test("switching placement between end and a corner remounts the child (documented)", () => {
    const registry = bin.make("other", "bar");
    const ui = (placement: WithShortcutPlacement) => (
      <ShortcutProvider registry={registry}>
        <WithShortcut keys="mod+k" placement={placement}>
          <button type="button">Save</button>
        </WithShortcut>
      </ShortcutProvider>
    );
    const view = render(ui("end"));
    const first = button(view.container);
    view.rerender(ui("top-end"));
    expect(button(view.container)).not.toBe(first);
    expect(wrapper(view.container)).not.toBeNull();
  });
});

describe("end renders no wrapper in any mode", () => {
  test.each(MODES)("%s: no data-slot=with-shortcut", (mode) => {
    const { container } = bin.on(
      "other",
      <WithShortcut keys="mod+k" placement="end">
        <button type="button">Save</button>
      </WithShortcut>,
      mode,
    );
    expect(wrapper(container)).toBeNull();
    expect(container.querySelector(".ls-with-shortcut")).toBeNull();
  });
});

describe("hooks, errors and cleanup", () => {
  test("hook order is stable when props flip", () => {
    const registry = bin.make("other", "inline");
    const ui = (visible: boolean, appearance: "hint" | "badge", aria: boolean) => (
      <ShortcutProvider registry={registry}>
        <WithShortcut
          keys="mod+k"
          visible={visible}
          appearance={appearance}
          ariaKeyShortcuts={aria}
        >
          <button type="button">Save</button>
        </WithShortcut>
      </ShortcutProvider>
    );
    const view = render(ui(true, "hint", true));
    view.rerender(ui(false, "badge", false));
    view.rerender(ui(true, "badge", true));
    expect(hint(view.container)?.getAttribute("data-slot")).toBe("badge");
    view.rerender(ui(true, "hint", false));
    expect(hint(view.container)?.getAttribute("data-slot")).toBe("hint");
    expect(button(view.container)?.hasAttribute("aria-describedby")).toBe(false);
  });

  test("changing keys updates the hint and aria-keyshortcuts", () => {
    const registry = bin.make("other", "inline");
    const ui = (keys: string) => (
      <ShortcutProvider registry={registry}>
        <WithShortcut keys={keys}>
          <button type="button">Save</button>
        </WithShortcut>
      </ShortcutProvider>
    );
    const view = render(ui("mod+k"));
    view.rerender(ui("alt+p"));
    expect(hint(view.container)?.querySelector('[data-slot="keys"]')?.textContent).toBe("Alt+P");
    expect(button(view.container)?.getAttribute("aria-keyshortcuts")).toBe("Alt+P");
  });

  test.each(MODES)("invalid keys throw in %s mode too (hooks run unconditionally)", (mode) => {
    const errors: unknown[] = [];
    const original = console.error;
    console.error = () => {};
    try {
      bin.on(
        "other",
        <ErrorBoundary onError={(error) => errors.push(error)}>
          <WithShortcut keys="mod+">
            <button type="button">Save</button>
          </WithShortcut>
        </ErrorBoundary>,
        mode,
      );
    } finally {
      console.error = original;
    }
    expect(errors).toHaveLength(1);
  });

  test("works in StrictMode, end and corner", () => {
    const { container } = bin.on(
      "other",
      <StrictMode>
        <WithShortcut keys="mod+k">
          <button type="button">A</button>
        </WithShortcut>
        <WithShortcut keys="mod+j" placement="top-end">
          <button type="button">B</button>
        </WithShortcut>
      </StrictMode>,
      "inline",
    );
    expect(container.querySelectorAll(".ls-with-shortcut__hint")).toHaveLength(2);
    for (const node of container.querySelectorAll("button")) {
      expect(node.getAttribute("aria-describedby")).not.toBeNull();
    }
  });

  test("unmounting removes the hint and the wrapper and leaves no node behind", () => {
    const view = bin.on(
      "other",
      <>
        <WithShortcut keys="mod+k">
          <button type="button">A</button>
        </WithShortcut>
        <WithShortcut keys="mod+j" placement="top-end">
          <button type="button">B</button>
        </WithShortcut>
      </>,
      "inline",
    );
    view.unmount();
    expect(document.body.querySelector(".ls-with-shortcut__hint, .ls-with-shortcut")).toBeNull();
  });

  test("a mode change after unmount does not throw (subscription removed)", () => {
    const registry = bin.make("other", "bar");
    const view = render(
      <ShortcutProvider registry={registry}>
        <WithShortcut keys="mod+k">
          <button type="button">A</button>
        </WithShortcut>
      </ShortcutProvider>,
    );
    view.unmount();
    expect(() => registry.hintMode.setMode("inline")).not.toThrow();
  });
});
