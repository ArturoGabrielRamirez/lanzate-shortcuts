import { cleanupDom, setupDom } from "../../dom";
import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import type { ReactNode } from "react";
import type { HintMode, ShortcutRegistry } from "../../../src/core";
import { ShortcutBar, ShortcutProvider, useShortcut, useShortcutScope } from "../../../src/react";
import type { ShortcutBarLayout, ShortcutBarPosition } from "../../../src/react";
import { createRegistryBin } from "../../helpers/registry-bin";

beforeAll(setupDom);
afterAll(cleanupDom);

const bin = createRegistryBin();
afterEach(() => {
  cleanup();
  bin.disposeAll();
});

const noop = () => {};
const bar = (container: HTMLElement) =>
  container.querySelector<HTMLDivElement>('[data-slot="bar"]');
const itemLabels = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-slot="bar-entry-label"]')].map((node) => node.textContent);
const itemKeys = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-slot="bar-item"] [data-slot="keys"]')].map(
    (node) => node.textContent,
  );

/** A registry in `mode` with the given labeled shortcuts, rendered with `ui`. */
function setup(
  ui: ReactNode,
  { mode = "bar", shortcuts = [] as readonly (readonly [string, string | undefined])[] } = {},
) {
  const registry = bin.make("other", mode as HintMode);
  for (const [keys, label] of shortcuts) registry.register(keys, noop, { label });
  const view = render(<ShortcutProvider registry={registry}>{ui}</ShortcutProvider>);
  return { registry, ...view };
}

const SAVE_OPEN: readonly (readonly [string, string])[] = [
  ["mod+s", "Save"],
  ["mod+o", "Open"],
];

describe("mode gate", () => {
  test("renders the bar in bar mode", () => {
    const { container } = setup(<ShortcutBar />, { shortcuts: SAVE_OPEN });
    expect(bar(container)).not.toBeNull();
    expect(bar(container)?.tagName).toBe("DIV");
    expect(bar(container)?.getAttribute("role")).toBe("group");
  });

  test.each(["inline", "disabled"] as const)("renders nothing in %s mode", (mode) => {
    const { container } = setup(<ShortcutBar />, { mode, shortcuts: SAVE_OPEN });
    expect(container.innerHTML).toBe("");
  });

  test.each(["inline", "disabled"] as const)(
    "%s mode holds no registry subscription at all",
    (mode) => {
      const registry = bin.make("other", mode);
      registry.register("mod+s", noop, { label: "Save" });
      const spy = spyOn(registry, "subscribe");
      const { container } = render(
        <ShortcutProvider registry={registry}>
          <ShortcutBar />
        </ShortcutProvider>,
      );
      expect(container.innerHTML).toBe("");
      expect(spy).toHaveBeenCalledTimes(0);
      spy.mockRestore();
    },
  );

  test("bar mode does subscribe (control for the test above), and switching away unsubscribes", () => {
    const registry = bin.make("other", "bar");
    registry.register("mod+s", noop, { label: "Save" });
    const original = registry.subscribe.bind(registry);
    const subscribe = spyOn(registry, "subscribe");
    let unsubscribed = 0;
    subscribe.mockImplementation((listener) => {
      const stop = original(listener);
      return () => {
        unsubscribed += 1;
        stop();
      };
    });
    const { container } = render(
      <ShortcutProvider registry={registry}>
        <ShortcutBar />
      </ShortcutProvider>,
    );
    expect(subscribe.mock.calls.length).toBeGreaterThan(0);
    const opened = subscribe.mock.calls.length;
    expect(bar(container)).not.toBeNull();
    act(() => registry.hintMode.setMode("inline"));
    expect(container.innerHTML).toBe("");
    expect(unsubscribed).toBe(opened);
    subscribe.mockRestore();
  });

  test("follows the mode live: bar, inline, bar", () => {
    const { container, registry } = setup(<ShortcutBar />, { shortcuts: SAVE_OPEN });
    expect(bar(container)).not.toBeNull();
    act(() => registry.hintMode.setMode("inline"));
    expect(bar(container)).toBeNull();
    act(() => registry.hintMode.setMode("bar"));
    expect(itemLabels(container)).toEqual(["Open", "Save"]);
  });
});

describe("empty state", () => {
  test("renders null when there is no shortcut at all", () => {
    const { container } = setup(<ShortcutBar label="Shortcuts" />);
    expect(container.innerHTML).toBe("");
  });

  test("renders null when every shortcut lacks a label", () => {
    const { container } = setup(<ShortcutBar label="Shortcuts" />, {
      shortcuts: [
        ["a", undefined],
        ["b", ""],
      ],
    });
    expect(container.innerHTML).toBe("");
  });

  test("renders null when scopes matches nothing", () => {
    const { container } = setup(<ShortcutBar scopes={["nowhere"]} />, { shortcuts: SAVE_OPEN });
    expect(container.innerHTML).toBe("");
  });

  test("appears when the first labeled shortcut registers and disappears when it unregisters", () => {
    const { container, registry } = setup(<ShortcutBar />);
    expect(bar(container)).toBeNull();
    let handle: ReturnType<ShortcutRegistry["register"]> | undefined;
    act(() => {
      handle = registry.register("mod+s", noop, { label: "Save" });
    });
    expect(itemLabels(container)).toEqual(["Save"]);
    act(() => handle?.unregister());
    expect(bar(container)).toBeNull();
    expect(container.innerHTML).toBe("");
  });
});

describe("entries", () => {
  test("one item per labeled shortcut with its label and the keys as a hint", () => {
    const { container } = setup(<ShortcutBar />, { shortcuts: SAVE_OPEN });
    const items = container.querySelectorAll('[data-slot="bar-item"]');
    expect(items).toHaveLength(2);
    expect(items[0]?.tagName).toBe("LI");
    expect(items[0]?.className).toBe("ls-bar__item");
    expect(container.querySelector('[data-slot="bar-list"]')?.tagName).toBe("UL");
    expect(container.querySelector('[data-slot="bar-list"]')?.className).toBe("ls-bar__list");
    expect(itemLabels(container)).toEqual(["Open", "Save"]);
    expect(itemKeys(container)).toEqual(["Ctrl+O", "Ctrl+S"]);
    const hint = items[0]?.querySelector('[data-slot="hint"]');
    expect(hint?.classList.contains("ls-bar__hint")).toBe(true);
    expect(hint?.getAttribute("data-hide-below")).toBe("never");
  });

  test("unlabeled shortcuts are dropped", () => {
    const { container } = setup(<ShortcutBar />, {
      shortcuts: [
        ["a", "Alpha"],
        ["b", undefined],
        ["c", ""],
      ],
    });
    expect(itemLabels(container)).toEqual(["Alpha"]);
  });

  test("keeps the registry order: newest first, then top scope first", () => {
    const registry = bin.make("other");
    registry.register("a", noop, { label: "First" });
    registry.register("b", noop, { label: "Second" });
    registry.pushScope("dialog");
    registry.register("c", noop, { label: "Third", scope: "dialog" });
    const expected = registry
      .getActiveShortcuts()
      .map((entry) => entry.label)
      .filter((label) => label !== undefined);
    const { container } = render(
      <ShortcutProvider registry={registry}>
        <ShortcutBar />
      </ShortcutProvider>,
    );
    expect(itemLabels(container)).toEqual(expected);
    expect(itemLabels(container)[0]).toBe("Third");
  });

  test("scopes filters by scope", () => {
    const registry = bin.make("other");
    registry.register("a", noop, { label: "Global one" });
    registry.pushScope("dialog");
    registry.register("b", noop, { label: "Dialog one", scope: "dialog" });
    const { container } = render(
      <ShortcutProvider registry={registry}>
        <ShortcutBar scopes={["dialog"]} />
      </ShortcutProvider>,
    );
    expect(itemLabels(container)).toEqual(["Dialog one"]);
  });

  test("a shadowed shortcut (same combination, same scope) is not listed: only what can fire", () => {
    const { container } = setup(<ShortcutBar />, {
      shortcuts: [
        ["mod+s", "Save"],
        ["mod+s", "Save a copy"],
      ],
    });
    expect(itemLabels(container)).toEqual(["Save a copy"]);
  });

  test("different combinations with the same label keep one item each", () => {
    const { container } = setup(<ShortcutBar />, {
      shortcuts: [
        ["a", "Same"],
        ["b", "Same"],
      ],
    });
    expect(itemLabels(container)).toEqual(["Same", "Same"]);
    expect(itemKeys(container).sort()).toEqual(["A", "B"]);
  });

  test("the key hint follows the platform: Ctrl on other, the command sign on mac", () => {
    const registry = bin.make("mac");
    registry.register("mod+s", noop, { label: "Save" });
    const { container } = render(
      <ShortcutProvider registry={registry}>
        <ShortcutBar />
      </ShortcutProvider>,
    );
    expect(itemKeys(container)).toEqual(["⌘S"]);
  });
});

describe("labels", () => {
  test("entry text comes through registry.getLabel, so resolveLabel translates it", async () => {
    const { createShortcutRegistry } = await import("../../../src/core");
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      resolveLabel: (label) => `<${label}>`,
    });
    registry.hintMode.setMode("bar");
    registry.register("mod+s", noop, { label: "Save" });
    const { container } = render(
      <ShortcutProvider registry={registry}>
        <ShortcutBar />
      </ShortcutProvider>,
    );
    expect(itemLabels(container)).toEqual(["<Save>"]);
    registry.dispose();
  });

  test("an entry whose resolved label is empty is dropped", async () => {
    const { createShortcutRegistry } = await import("../../../src/core");
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      resolveLabel: (label) => (label === "Hidden" ? "" : label),
    });
    registry.hintMode.setMode("bar");
    registry.register("a", noop, { label: "Hidden" });
    registry.register("b", noop, { label: "Shown" });
    const { container } = render(
      <ShortcutProvider registry={registry}>
        <ShortcutBar />
      </ShortcutProvider>,
    );
    expect(itemLabels(container)).toEqual(["Shown"]);
    registry.dispose();
  });

  test("the heading is the label prop and the library adds no text of its own", () => {
    const { container } = setup(<ShortcutBar label="Quick keys" />, { shortcuts: SAVE_OPEN });
    const heading = container.querySelector('[data-slot="bar-label"]');
    expect(heading?.textContent).toBe("Quick keys");
    expect(heading?.className).toBe("ls-bar__label");
    expect(bar(container)?.textContent).toBe("Quick keysOpenCtrl+OSaveCtrl+S");
  });

  test.each([undefined, null, false, ""] as const)("no heading element for label=%p", (label) => {
    const { container } = setup(<ShortcutBar label={label} />, { shortcuts: SAVE_OPEN });
    expect(container.querySelector('[data-slot="bar-label"]')).toBeNull();
  });

  test("the heading accepts a node", () => {
    const { container } = setup(<ShortcutBar label={<em>Keys</em>} />, { shortcuts: SAVE_OPEN });
    expect(container.querySelector('[data-slot="bar-label"] em')?.textContent).toBe("Keys");
  });
});

describe("accessible name", () => {
  test("label and no caller name: aria-labelledby points at the heading id", () => {
    const { container } = setup(<ShortcutBar label="Quick keys" />, { shortcuts: SAVE_OPEN });
    const heading = container.querySelector('[data-slot="bar-label"]');
    expect(heading?.id).not.toBe("");
    expect(bar(container)?.getAttribute("aria-labelledby")).toBe(heading?.id ?? "missing");
    expect(bar(container)?.hasAttribute("aria-label")).toBe(false);
  });

  test("no label and no caller name: neither attribute", () => {
    const { container } = setup(<ShortcutBar />, { shortcuts: SAVE_OPEN });
    expect(bar(container)?.hasAttribute("aria-labelledby")).toBe(false);
    expect(bar(container)?.hasAttribute("aria-label")).toBe(false);
  });

  test("a caller aria-label wins: no aria-labelledby even with a heading", () => {
    const { container } = setup(<ShortcutBar label="Quick keys" aria-label="Shortcuts" />, {
      shortcuts: SAVE_OPEN,
    });
    expect(bar(container)?.getAttribute("aria-label")).toBe("Shortcuts");
    expect(bar(container)?.hasAttribute("aria-labelledby")).toBe(false);
  });

  test("a caller aria-labelledby wins over the heading id", () => {
    const { container } = setup(<ShortcutBar label="Quick keys" aria-labelledby="outside" />, {
      shortcuts: SAVE_OPEN,
    });
    expect(bar(container)?.getAttribute("aria-labelledby")).toBe("outside");
  });

  test("a caller aria-labelledby without a heading is applied", () => {
    const { container } = setup(<ShortcutBar aria-labelledby="outside" />, {
      shortcuts: SAVE_OPEN,
    });
    expect(bar(container)?.getAttribute("aria-labelledby")).toBe("outside");
  });

  test("two bars get two different heading ids", () => {
    const { container } = setup(
      <>
        <ShortcutBar label="One" />
        <ShortcutBar label="Two" />
      </>,
      { shortcuts: SAVE_OPEN },
    );
    const ids = [...container.querySelectorAll('[data-slot="bar-label"]')].map((n) => n.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  test("no aria-live anywhere in the bar", () => {
    const { container } = setup(<ShortcutBar label="Quick keys" />, { shortcuts: SAVE_OPEN });
    expect(container.querySelector("[aria-live]")).toBeNull();
  });

  test("the separator dot is not in the DOM", () => {
    const { container } = setup(<ShortcutBar />, { shortcuts: SAVE_OPEN });
    expect(bar(container)?.textContent).not.toContain("·");
    expect(bar(container)?.textContent).not.toContain("·");
  });
});

describe("data attributes and classes", () => {
  test("defaults: bottom, inline, md, subtle, touch", () => {
    const { container } = setup(<ShortcutBar />, { shortcuts: SAVE_OPEN });
    const root = bar(container);
    expect(root?.getAttribute("data-position")).toBe("bottom");
    expect(root?.getAttribute("data-layout")).toBe("inline");
    expect(root?.getAttribute("data-size")).toBe("md");
    expect(root?.getAttribute("data-tone")).toBe("subtle");
    expect(root?.getAttribute("data-hide-below")).toBe("touch");
    expect(root?.className).toBe("ls-bar ls-bar--bottom");
  });

  test.each(["bottom", "bottom-start", "bottom-end", "static"] as const)(
    "position %s sets data-position and the ls-bar--<position> class",
    (position: ShortcutBarPosition) => {
      const { container } = setup(<ShortcutBar position={position} />, { shortcuts: SAVE_OPEN });
      expect(bar(container)?.getAttribute("data-position")).toBe(position);
      expect(bar(container)?.classList.contains(`ls-bar--${position}`)).toBe(true);
    },
  );

  test.each(["inline", "stacked"] as const)(
    "layout %s sets data-layout and the stacked class only for stacked",
    (layout: ShortcutBarLayout) => {
      const { container } = setup(<ShortcutBar layout={layout} />, { shortcuts: SAVE_OPEN });
      expect(bar(container)?.getAttribute("data-layout")).toBe(layout);
      expect(bar(container)?.classList.contains("ls-bar--stacked")).toBe(layout === "stacked");
    },
  );

  test("size sm sets data-size, the sm class and the size of every inner hint", () => {
    const { container } = setup(<ShortcutBar size="sm" />, { shortcuts: SAVE_OPEN });
    expect(bar(container)?.getAttribute("data-size")).toBe("sm");
    expect(bar(container)?.classList.contains("ls-bar--sm")).toBe(true);
    const hints = [...container.querySelectorAll('[data-slot="hint"]')];
    expect(hints).toHaveLength(2);
    for (const hint of hints) expect(hint.getAttribute("data-size")).toBe("sm");
  });

  test("size md has no sm class", () => {
    const { container } = setup(<ShortcutBar size="md" />, { shortcuts: SAVE_OPEN });
    expect(bar(container)?.classList.contains("ls-bar--sm")).toBe(false);
  });

  test.each(["subtle", "normal"] as const)("tone %s sets data-tone", (tone) => {
    const { container } = setup(<ShortcutBar tone={tone} />, { shortcuts: SAVE_OPEN });
    expect(bar(container)?.getAttribute("data-tone")).toBe(tone);
  });

  test.each(["touch", "sm", "md", "lg", "never"] as const)(
    "hideBelow %s sets data-hide-below",
    (hideBelow) => {
      const { container } = setup(<ShortcutBar hideBelow={hideBelow} />, {
        shortcuts: SAVE_OPEN,
      });
      expect(bar(container)?.getAttribute("data-hide-below")).toBe(hideBelow);
    },
  );

  test("tone has no class: the rule keys on data-tone", () => {
    const { container } = setup(<ShortcutBar tone="normal" />, { shortcuts: SAVE_OPEN });
    expect(bar(container)?.className).not.toContain("normal");
    expect(bar(container)?.className).not.toContain("subtle");
  });

  test("className is appended, rest props reach the root and role/data-* cannot be overridden", () => {
    const { container } = setup(
      <ShortcutBar
        className="mine"
        id="main-bar"
        title="Tips"
        {...({ role: "toolbar", "data-position": "static", "data-slot": "x" } as object)}
      />,
      { shortcuts: SAVE_OPEN },
    );
    const root = container.querySelector("#main-bar");
    expect(root?.className).toBe("ls-bar ls-bar--bottom mine");
    expect(root?.getAttribute("title")).toBe("Tips");
    expect(root?.getAttribute("role")).toBe("group");
    expect(root?.getAttribute("data-position")).toBe("bottom");
    expect(root?.getAttribute("data-slot")).toBe("bar");
  });

  test("forwards the ref to the root element", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = setup(<ShortcutBar ref={ref} />, { shortcuts: SAVE_OPEN });
    expect(ref.current).toBe(bar(container));
  });

  test("the ref is null while the bar renders nothing", () => {
    const ref = createRef<HTMLDivElement>();
    setup(<ShortcutBar ref={ref} />, { mode: "inline", shortcuts: SAVE_OPEN });
    expect(ref.current).toBeNull();
  });
});

describe("live updates", () => {
  function Panel({ open }: { open: boolean }) {
    useShortcut("mod+s", noop, { label: "Save" });
    return open ? <Dialog /> : null;
  }
  function Dialog() {
    useShortcutScope("dialog");
    useShortcut("escape", noop, { label: "Close", scope: "dialog" });
    return null;
  }
  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen((value) => !value)}>
          toggle
        </button>
        <Panel open={open} />
        <ShortcutBar />
      </>
    );
  }

  test("pushing a scope adds its shortcuts on top and popping it removes them", () => {
    const { container, getByText } = setup(<Harness />);
    expect(itemLabels(container)).toEqual(["Save"]);
    act(() => getByText("toggle").click());
    expect(itemLabels(container)).toEqual(["Close", "Save"]);
    act(() => getByText("toggle").click());
    expect(itemLabels(container)).toEqual(["Save"]);
  });

  test("an exclusive scope hides what is outside it", () => {
    const { container, registry } = setup(<ShortcutBar />, { shortcuts: SAVE_OPEN });
    let pop: (() => void) | undefined;
    act(() => {
      pop = registry.pushScope("modal", { exclusive: true });
      registry.register("escape", noop, { label: "Dismiss", scope: "modal" });
    });
    expect(itemLabels(container)).toEqual(["Dismiss"]);
    act(() => pop?.());
    expect(itemLabels(container).sort()).toEqual(["Open", "Save"]);
  });

  test("unregistering one shortcut removes only its item", () => {
    const { container, registry } = setup(<ShortcutBar />);
    let save: ReturnType<ShortcutRegistry["register"]> | undefined;
    act(() => {
      save = registry.register("mod+s", noop, { label: "Save" });
      registry.register("mod+o", noop, { label: "Open" });
    });
    expect(itemLabels(container)).toEqual(["Open", "Save"]);
    act(() => save?.unregister());
    expect(itemLabels(container)).toEqual(["Open"]);
  });

  test("updating a label through the handle updates the item", () => {
    const { container, registry } = setup(<ShortcutBar />);
    let handle: ReturnType<ShortcutRegistry["register"]> | undefined;
    act(() => {
      handle = registry.register("mod+s", noop, { label: "Save" });
    });
    act(() => handle?.update({ label: "Save all" }));
    expect(itemLabels(container)).toEqual(["Save all"]);
  });

  test("a disabled shortcut is not listed", () => {
    const { container, registry } = setup(<ShortcutBar />);
    act(() => {
      registry.register("a", noop, { label: "On" });
      registry.register("b", noop, { label: "Off", enabled: false });
    });
    expect(itemLabels(container)).toEqual(["On"]);
  });

  test("two providers keep two independent bars", () => {
    const one = bin.make("other");
    const two = bin.make("other");
    one.register("a", noop, { label: "Alpha" });
    two.register("b", noop, { label: "Beta" });
    const { container } = render(
      <>
        <ShortcutProvider registry={one}>
          <div data-testid="one">
            <ShortcutBar />
          </div>
        </ShortcutProvider>
        <ShortcutProvider registry={two}>
          <div data-testid="two">
            <ShortcutBar />
          </div>
        </ShortcutProvider>
      </>,
    );
    const within = (id: string) =>
      itemLabels(container.querySelector(`[data-testid="${id}"]`) as HTMLElement);
    expect(within("one")).toEqual(["Alpha"]);
    expect(within("two")).toEqual(["Beta"]);
    act(() => {
      one.register("c", noop, { label: "Gamma" });
    });
    expect(within("one")).toEqual(["Gamma", "Alpha"]);
    expect(within("two")).toEqual(["Beta"]);
  });
});

describe("cleanup and StrictMode", () => {
  test("unmounting removes the registry subscription and the DOM", () => {
    const registry = bin.make("other");
    registry.register("a", noop, { label: "Alpha" });
    const original = registry.subscribe.bind(registry);
    let active = 0;
    const spy = spyOn(registry, "subscribe").mockImplementation((listener) => {
      active += 1;
      const stop = original(listener);
      return () => {
        active -= 1;
        stop();
      };
    });
    const { container, unmount } = render(
      <ShortcutProvider registry={registry}>
        <ShortcutBar />
      </ShortcutProvider>,
    );
    expect(active).toBeGreaterThan(0);
    unmount();
    expect(active).toBe(0);
    expect(container.innerHTML).toBe("");
    spy.mockRestore();
  });

  test("renders the same under StrictMode", () => {
    const registry = bin.make("other");
    registry.register("a", noop, { label: "Alpha" });
    const { container } = render(
      <StrictMode>
        <ShortcutProvider registry={registry}>
          <ShortcutBar label="Keys" />
        </ShortcutProvider>
      </StrictMode>,
    );
    expect(itemLabels(container)).toEqual(["Alpha"]);
    expect(container.querySelectorAll('[data-slot="bar"]')).toHaveLength(1);
  });
});
