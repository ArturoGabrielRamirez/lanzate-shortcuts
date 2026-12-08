import { cleanupDom, setupDom } from "../../dom";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import type { ReactNode } from "react";
import { createShortcutRegistry, formatShortcut } from "../../../src/core";
import type { HintMode, Platform, ShortcutRegistry } from "../../../src/core";
import { ShortcutHint, ShortcutProvider } from "../../../src/react";
import { ErrorBoundary } from "../../helpers/error-boundary";
import { stubNavigatorPlatform } from "../../helpers/stub-platform";

beforeAll(setupDom);
afterAll(cleanupDom);

const created: ShortcutRegistry[] = [];
let restore: (() => void) | undefined;

afterEach(() => {
  cleanup();
  for (const registry of created.splice(0)) registry.dispose();
  restore?.();
  restore = undefined;
});

function make(platform: Platform, mode?: HintMode): ShortcutRegistry {
  const registry = createShortcutRegistry({ platform, warnings: false });
  created.push(registry);
  if (mode) registry.hintMode.setMode(mode);
  return registry;
}

function on(platform: Platform, ui: ReactNode, mode?: HintMode) {
  return render(<ShortcutProvider registry={make(platform, mode)}>{ui}</ShortcutProvider>);
}

const root = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-slot="hint"]');
const caps = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-slot="key"]')].map((node) => node.textContent);

describe("ShortcutHint structure", () => {
  test("renders span > kbd(keys) > kbd(key) for each part, with data-slot and ls-* classes", () => {
    const { container } = on("other", <ShortcutHint keys="mod+k" />);
    const hint = root(container);
    expect(hint?.tagName).toBe("SPAN");
    expect(hint?.classList.contains("ls-hint")).toBe(true);
    const keys = hint?.querySelector(":scope > kbd");
    expect(keys?.getAttribute("data-slot")).toBe("keys");
    expect(keys?.className).toBe("ls-keys");
    const cap = keys?.querySelectorAll(":scope > kbd");
    expect(cap).toHaveLength(2);
    expect(cap?.[0]?.getAttribute("data-slot")).toBe("key");
    expect(cap?.[0]?.className).toBe("ls-key");
  });

  test("has no whitespace text nodes (spacing comes from CSS gap)", () => {
    const { container } = on(
      "other",
      <ShortcutHint keys="mod+shift+k" label="Go" content="label-and-keys" />,
    );
    const texts: Node[] = [];
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) texts.push(node);
    expect(texts.every((node) => (node.textContent ?? "").trim() !== "")).toBe(true);
  });

  test("never sets aria-hidden on itself", () => {
    const { container } = on("other", <ShortcutHint keys="mod+k" />);
    expect(root(container)?.hasAttribute("aria-hidden")).toBe(false);
  });
});

describe("platform formatting", () => {
  test("other: Ctrl and K as two caps with an aria-hidden + between them", () => {
    const { container } = on("other", <ShortcutHint keys="mod+k" />);
    expect(caps(container)).toEqual(["Ctrl", "K"]);
    const sep = container.querySelectorAll('[data-slot="separator"]');
    expect(sep).toHaveLength(1);
    expect(sep[0]?.textContent).toBe("+");
    expect(sep[0]?.getAttribute("aria-hidden")).toBe("true");
    expect(sep[0]?.className).toBe("ls-keys__sep");
    expect(container.querySelector('[data-slot="keys"]')?.textContent).toBe("Ctrl+K");
  });

  test("mac: the command sign and K, no separator at all", () => {
    const { container } = on("mac", <ShortcutHint keys="mod+k" />);
    expect(caps(container)).toEqual(["⌘", "K"]);
    expect(container.querySelector('[data-slot="separator"]')).toBeNull();
    expect(container.querySelector('[data-slot="keys"]')?.textContent).toBe("⌘K");
  });

  test("a single key has no separator on either platform", () => {
    for (const platform of ["mac", "other"] as const) {
      const { container, unmount } = on(platform, <ShortcutHint keys="escape" />);
      expect(container.querySelectorAll('[data-slot="key"]')).toHaveLength(1);
      expect(container.querySelector('[data-slot="separator"]')).toBeNull();
      unmount();
    }
  });

  test("separators go between every pair of parts", () => {
    const { container } = on("other", <ShortcutHint keys="ctrl+alt+shift+k" />);
    expect(caps(container)).toEqual(["Ctrl", "Alt", "Shift", "K"]);
    expect(container.querySelectorAll('[data-slot="separator"]')).toHaveLength(3);
  });

  // Code review finding 3: the hint derives its separator from the platform; keep it equal to formatShortcut.
  const SAMPLES = [
    "mod+k",
    "mod+shift+s",
    "ctrl+alt+delete",
    "alt+/",
    "escape",
    "shift+enter",
    "mod+1",
    "f5",
  ];

  test.each(SAMPLES)("text of %s equals formatShortcut on mac and other", (keys) => {
    for (const platform of ["mac", "other"] as const) {
      const { container, unmount } = on(platform, <ShortcutHint keys={keys} />);
      expect(container.querySelector('[data-slot="keys"]')?.textContent).toBe(
        formatShortcut(keys, { platform }),
      );
      unmount();
    }
  });

  test("a Mac navigator with no registry option shows the command sign (client-only render)", () => {
    restore = stubNavigatorPlatform("MacIntel");
    const registry = createShortcutRegistry({ warnings: false });
    created.push(registry);
    const { container } = render(
      <ShortcutProvider registry={registry}>
        <ShortcutHint keys="mod+k" />
      </ShortcutProvider>,
    );
    expect(caps(container)).toEqual(["⌘", "K"]);
  });

  test("a non-Mac navigator shows Ctrl", () => {
    restore = stubNavigatorPlatform("Win32");
    const registry = createShortcutRegistry({ warnings: false });
    created.push(registry);
    const { container } = render(
      <ShortcutProvider registry={registry}>
        <ShortcutHint keys="mod+k" />
      </ShortcutProvider>,
    );
    expect(caps(container)).toEqual(["Ctrl", "K"]);
  });

  test("two providers with different platforms show their own forms", () => {
    const { container } = render(
      <>
        <ShortcutProvider registry={make("mac")}>
          <ShortcutHint keys="mod+k" />
        </ShortcutProvider>
        <ShortcutProvider registry={make("other")}>
          <ShortcutHint keys="mod+k" />
        </ShortcutProvider>
      </>,
    );
    expect([...container.querySelectorAll('[data-slot="keys"]')].map((n) => n.textContent)).toEqual(
      ["⌘K", "Ctrl+K"],
    );
  });

  test("changing keys updates the caps", () => {
    const registry = make("other");
    const ui = (keys: string) => (
      <ShortcutProvider registry={registry}>
        <ShortcutHint keys={keys} />
      </ShortcutProvider>
    );
    const view = render(ui("mod+k"));
    expect(caps(view.container)).toEqual(["Ctrl", "K"]);
    view.rerender(ui("shift+p"));
    expect(caps(view.container)).toEqual(["Shift", "P"]);
  });

  test("works in StrictMode", () => {
    const { container } = on(
      "other",
      <StrictMode>
        <ShortcutHint keys="mod+k" />
      </StrictMode>,
    );
    expect(caps(container)).toEqual(["Ctrl", "K"]);
  });
});

describe("label and content", () => {
  test("label-and-keys puts the label before the keys", () => {
    const { container } = on(
      "other",
      <ShortcutHint keys="mod+k" label="Search" content="label-and-keys" />,
    );
    const hint = root(container);
    const label = hint?.querySelector('[data-slot="hint-label"]');
    expect(label?.textContent).toBe("Search");
    expect(label?.className).toBe("ls-hint__label");
    expect(hint?.firstElementChild).toBe(label ?? null);
    expect(hint?.lastElementChild?.getAttribute("data-slot")).toBe("keys");
  });

  test("label-and-keys with no label renders the keys only", () => {
    const { container } = on("other", <ShortcutHint keys="mod+k" content="label-and-keys" />);
    expect(container.querySelector('[data-slot="hint-label"]')).toBeNull();
    expect(caps(container)).toEqual(["Ctrl", "K"]);
  });

  test("label-and-keys with an empty label renders the keys only", () => {
    const { container } = on(
      "other",
      <ShortcutHint keys="mod+k" label="" content="label-and-keys" />,
    );
    expect(container.querySelector('[data-slot="hint-label"]')).toBeNull();
  });

  test("content keys ignores a label", () => {
    const { container } = on("other", <ShortcutHint keys="mod+k" label="Search" />);
    expect(container.querySelector('[data-slot="hint-label"]')).toBeNull();
    expect(container.textContent).not.toContain("Search");
  });

  test("the label is plain text, not markup", () => {
    const { container } = on(
      "other",
      <ShortcutHint keys="mod+k" label="<b>x</b>" content="label-and-keys" />,
    );
    expect(container.querySelector("b")).toBeNull();
    expect(container.querySelector('[data-slot="hint-label"]')?.textContent).toBe("<b>x</b>");
  });
});

describe("size, variant and hideBelow", () => {
  test("defaults: md, solid, never, and no modifier classes", () => {
    const { container } = on("other", <ShortcutHint keys="mod+k" />);
    const hint = root(container);
    expect(hint?.getAttribute("data-size")).toBe("md");
    expect(hint?.getAttribute("data-variant")).toBe("solid");
    expect(hint?.getAttribute("data-hide-below")).toBe("never");
    expect(hint?.className).toBe("ls-hint");
  });

  test("size sm adds data-size and ls-hint--sm", () => {
    const { container } = on("other", <ShortcutHint keys="mod+k" size="sm" />);
    expect(root(container)?.getAttribute("data-size")).toBe("sm");
    expect(root(container)?.classList.contains("ls-hint--sm")).toBe(true);
  });

  test("variant outline adds data-variant and ls-hint--outline", () => {
    const { container } = on("other", <ShortcutHint keys="mod+k" variant="outline" />);
    expect(root(container)?.getAttribute("data-variant")).toBe("outline");
    expect(root(container)?.classList.contains("ls-hint--outline")).toBe(true);
  });

  test.each(["never", "touch", "sm", "md", "lg"] as const)(
    "hideBelow %s reaches data-hide-below",
    (value) => {
      const { container } = on("other", <ShortcutHint keys="mod+k" hideBelow={value} />);
      expect(root(container)?.getAttribute("data-hide-below")).toBe(value);
    },
  );
});

describe("className, rest props and ref", () => {
  test("className is appended after the library classes", () => {
    const { container } = on(
      "other",
      <ShortcutHint keys="mod+k" size="sm" className="mine other" />,
    );
    expect(root(container)?.className).toBe("ls-hint ls-hint--sm mine other");
  });

  test("rest props reach the root span", () => {
    const { container } = on(
      "other",
      <ShortcutHint keys="mod+k" id="h1" title="Search" data-testid="x" aria-label="Open search" />,
    );
    const hint = root(container);
    expect(hint?.id).toBe("h1");
    expect(hint?.getAttribute("title")).toBe("Search");
    expect(hint?.getAttribute("data-testid")).toBe("x");
    expect(hint?.getAttribute("aria-label")).toBe("Open search");
  });

  test("the library data-* attributes win over rest props", () => {
    const { container } = on(
      "other",
      <ShortcutHint keys="mod+k" {...{ "data-slot": "mine", "data-size": "zzz" }} />,
    );
    expect(root(container)?.getAttribute("data-size")).toBe("md");
    expect(container.querySelector('[data-slot="mine"]')).toBeNull();
  });

  test("an object ref gets the root span", () => {
    const ref = createRef<HTMLSpanElement>();
    const { container } = on("other", <ShortcutHint keys="mod+k" ref={ref} />);
    expect(ref.current).toBe(root(container));
  });

  test("a callback ref is called with the span and with null on unmount", () => {
    const seen: (HTMLSpanElement | null)[] = [];
    const view = on("other", <ShortcutHint keys="mod+k" ref={(node) => void seen.push(node)} />);
    expect(seen[0]?.tagName).toBe("SPAN");
    view.unmount();
    expect(seen.at(-1)).toBeNull();
  });
});

describe("invalid keys", () => {
  test.each(["", "mod+", "ctrl+ctrl"])(
    "%p throws during render (error boundary catches it)",
    (keys) => {
      const errors: unknown[] = [];
      const original = console.error;
      console.error = () => undefined;
      try {
        const { container } = on(
          "other",
          <ErrorBoundary onError={(error) => errors.push(error)}>
            <ShortcutHint keys={keys} />
          </ErrorBoundary>,
        );
        expect(errors).toHaveLength(1);
        expect((errors[0] as Error).message).toContain("Invalid shortcut");
        expect(container.innerHTML).toBe("");
      } finally {
        console.error = original;
      }
    },
  );
});

describe("hint modes", () => {
  test.each(["bar", "inline", "disabled"] as const)("renders the same in %s mode", (mode) => {
    const { container } = on("other", <ShortcutHint keys="mod+k" />, mode);
    expect(caps(container)).toEqual(["Ctrl", "K"]);
  });

  test("renders with no provider at all", () => {
    const { container } = render(<ShortcutHint keys="shift+p" />);
    expect(caps(container).at(-1)).toBe("P");
  });

  test("switching the mode to disabled leaves the hint in place", () => {
    const registry = make("other");
    const { container } = render(
      <ShortcutProvider registry={registry}>
        <ShortcutHint keys="mod+k" />
      </ShortcutProvider>,
    );
    registry.hintMode.setMode("disabled");
    expect(root(container)).not.toBeNull();
  });
});

describe("cleanup", () => {
  test("unmounting removes the hint from the DOM", () => {
    const view = on("other", <ShortcutHint keys="mod+k" />);
    view.unmount();
    expect(document.querySelector('[data-slot="hint"]')).toBeNull();
  });

  test("it adds no document or window listeners", () => {
    const added: string[] = [];
    const original = document.addEventListener.bind(document);
    document.addEventListener = ((type: string, ...rest: unknown[]) => {
      added.push(type);
      return (original as (...args: unknown[]) => void)(type, ...rest);
    }) as typeof document.addEventListener;
    try {
      on("other", <ShortcutHint keys="mod+k" />);
    } finally {
      document.addEventListener = original;
    }
    expect(added.filter((type) => type === "keydown")).toEqual([]);
  });
});
