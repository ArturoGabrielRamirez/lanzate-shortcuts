import { cleanupDom, setupDom } from "../../dom";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { createShortcutRegistry } from "../../../src/core";
import { ShortcutBadge, ShortcutProvider } from "../../../src/react";
import { ErrorBoundary } from "../../helpers/error-boundary";
import { createRegistryBin } from "../../helpers/registry-bin";
import { stubNavigatorPlatform } from "../../helpers/stub-platform";

beforeAll(setupDom);
afterAll(cleanupDom);

const bin = createRegistryBin();
let restore: (() => void) | undefined;

afterEach(() => {
  cleanup();
  bin.disposeAll();
  restore?.();
  restore = undefined;
});

const root = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-slot="badge"]');
const caps = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-slot="key"]')].map((node) => node.textContent);

describe("structure", () => {
  test("renders span[role=img] > one kbd with the main key only", () => {
    const { container } = bin.on("other", <ShortcutBadge keys="mod+shift+k" />);
    const badge = root(container);
    expect(badge?.tagName).toBe("SPAN");
    expect(badge?.getAttribute("role")).toBe("img");
    expect(badge?.className).toBe("ls-badge");
    expect(badge?.children).toHaveLength(1);
    expect(badge?.firstElementChild?.tagName).toBe("KBD");
    expect(badge?.firstElementChild?.className).toBe("ls-key");
    expect(caps(container)).toEqual(["K"]);
    expect(container.querySelector('[data-slot="separator"]')).toBeNull();
  });

  test("a long key name still shows as the single main key", () => {
    const { container } = bin.on("other", <ShortcutBadge keys="mod+escape" />);
    expect(caps(container)).toHaveLength(1);
    expect(caps(container)[0]).not.toBe("Ctrl");
    expect(root(container)?.getAttribute("aria-label")).toBe(`Ctrl + ${caps(container)[0]}`);
  });

  test("a single key with no modifier is its own main key", () => {
    const { container } = bin.on("other", <ShortcutBadge keys="f5" />);
    expect(caps(container)).toEqual(["F5"]);
    expect(root(container)?.getAttribute("aria-label")).toBe("F5");
  });

  test("never sets aria-hidden on itself", () => {
    const { container } = bin.on("other", <ShortcutBadge keys="mod+k" />);
    expect(root(container)?.hasAttribute("aria-hidden")).toBe(false);
  });

  test("works in StrictMode", () => {
    const { container } = bin.on(
      "other",
      <StrictMode>
        <ShortcutBadge keys="mod+k" />
      </StrictMode>,
    );
    expect(caps(container)).toEqual(["K"]);
  });
});

describe("accessible name and title (default)", () => {
  test("other platform: aria-label and title are 'Ctrl + K'", () => {
    const { container } = bin.on("other", <ShortcutBadge keys="mod+k" />);
    expect(root(container)?.getAttribute("aria-label")).toBe("Ctrl + K");
    expect(root(container)?.getAttribute("title")).toBe("Ctrl + K");
  });

  test("mac platform: aria-label and title use the command sign", () => {
    const { container } = bin.on("mac", <ShortcutBadge keys="mod+k" />);
    expect(root(container)?.getAttribute("aria-label")).toBe("⌘ + K");
    expect(root(container)?.getAttribute("title")).toBe("⌘ + K");
    expect(caps(container)).toEqual(["K"]);
  });

  test("a Mac navigator with no registry option names the badge with the command sign", () => {
    restore = stubNavigatorPlatform("MacIntel");
    const registry = createShortcutRegistry({ warnings: false });
    const { container } = render(
      <ShortcutProvider registry={registry}>
        <ShortcutBadge keys="mod+shift+k" />
      </ShortcutProvider>,
    );
    expect(root(container)?.getAttribute("aria-label")).toBe("⇧ + ⌘ + K");
    registry.dispose();
  });

  test("a non-Mac navigator names the badge with Ctrl", () => {
    restore = stubNavigatorPlatform("Win32");
    const registry = createShortcutRegistry({ warnings: false });
    const { container } = render(
      <ShortcutProvider registry={registry}>
        <ShortcutBadge keys="mod+k" />
      </ShortcutProvider>,
    );
    expect(root(container)?.getAttribute("aria-label")).toBe("Ctrl + K");
    registry.dispose();
  });

  test("changing keys updates the main key, the name and the title", () => {
    const registry = bin.make("other");
    const ui = (keys: string) => (
      <ShortcutProvider registry={registry}>
        <ShortcutBadge keys={keys} />
      </ShortcutProvider>
    );
    const view = render(ui("mod+k"));
    view.rerender(ui("alt+p"));
    expect(caps(view.container)).toEqual(["P"]);
    expect(root(view.container)?.getAttribute("aria-label")).toBe("Alt + P");
    expect(root(view.container)?.getAttribute("title")).toBe("Alt + P");
  });
});

describe("caller aria-label, aria-labelledby and title", () => {
  test("a caller aria-label wins and the default title is not set", () => {
    const { container } = bin.on("other", <ShortcutBadge keys="mod+k" aria-label="Open search" />);
    expect(root(container)?.getAttribute("aria-label")).toBe("Open search");
    expect(root(container)?.hasAttribute("title")).toBe(false);
  });

  test("a caller aria-labelledby wins: no library aria-label and no default title", () => {
    const { container } = bin.on(
      "other",
      <>
        <span id="lbl">Search</span>
        <ShortcutBadge keys="mod+k" aria-labelledby="lbl" />
      </>,
    );
    const badge = root(container);
    expect(badge?.getAttribute("aria-labelledby")).toBe("lbl");
    expect(badge?.hasAttribute("aria-label")).toBe(false);
    expect(badge?.hasAttribute("title")).toBe(false);
  });

  test("a caller title wins over the combination and the aria-label stays the combination", () => {
    const { container } = bin.on("mac", <ShortcutBadge keys="mod+k" title="Search" />);
    expect(root(container)?.getAttribute("title")).toBe("Search");
    expect(root(container)?.getAttribute("aria-label")).toBe("⌘ + K");
  });

  test("caller aria-label and title together are both kept", () => {
    const { container } = bin.on(
      "other",
      <ShortcutBadge keys="mod+k" aria-label="Open search" title="Hover text" />,
    );
    expect(root(container)?.getAttribute("aria-label")).toBe("Open search");
    expect(root(container)?.getAttribute("title")).toBe("Hover text");
  });

  test("the rules are the same on mac and other", () => {
    for (const platform of ["mac", "other"] as const) {
      const { container, unmount } = bin.on(
        platform,
        <ShortcutBadge keys="mod+k" aria-label="Custom" />,
      );
      expect(root(container)?.getAttribute("aria-label")).toBe("Custom");
      expect(root(container)?.hasAttribute("title")).toBe(false);
      unmount();
    }
  });
});

describe("size, variant and hideBelow", () => {
  test("defaults: md, solid, never, and no modifier classes", () => {
    const { container } = bin.on("other", <ShortcutBadge keys="mod+k" />);
    const badge = root(container);
    expect(badge?.getAttribute("data-size")).toBe("md");
    expect(badge?.getAttribute("data-variant")).toBe("solid");
    expect(badge?.getAttribute("data-hide-below")).toBe("never");
    expect(badge?.className).toBe("ls-badge");
  });

  test("size sm and variant outline add data-* and modifier classes", () => {
    const { container } = bin.on(
      "other",
      <ShortcutBadge keys="mod+k" size="sm" variant="outline" />,
    );
    const badge = root(container);
    expect(badge?.getAttribute("data-size")).toBe("sm");
    expect(badge?.getAttribute("data-variant")).toBe("outline");
    expect(badge?.className).toBe("ls-badge ls-badge--sm ls-badge--outline");
  });

  test.each(["never", "touch", "sm", "md", "lg"] as const)(
    "hideBelow %s reaches data-hide-below",
    (value) => {
      const { container } = bin.on("other", <ShortcutBadge keys="mod+k" hideBelow={value} />);
      expect(root(container)?.getAttribute("data-hide-below")).toBe(value);
    },
  );
});

describe("className, rest props and ref", () => {
  test("className is appended after the library classes", () => {
    const { container } = bin.on(
      "other",
      <ShortcutBadge keys="mod+k" size="sm" className="mine" />,
    );
    expect(root(container)?.className).toBe("ls-badge ls-badge--sm mine");
  });

  test("rest props reach the root span", () => {
    const { container } = bin.on("other", <ShortcutBadge keys="mod+k" id="b1" data-testid="x" />);
    expect(root(container)?.id).toBe("b1");
    expect(root(container)?.getAttribute("data-testid")).toBe("x");
  });

  test("library data-* and role win over rest props", () => {
    const { container } = bin.on(
      "other",
      <ShortcutBadge keys="mod+k" {...{ "data-size": "zzz", role: "note" }} />,
    );
    expect(root(container)?.getAttribute("data-size")).toBe("md");
    expect(root(container)?.getAttribute("role")).toBe("img");
  });

  test("an object ref gets the root span", () => {
    const ref = createRef<HTMLSpanElement>();
    const { container } = bin.on("other", <ShortcutBadge keys="mod+k" ref={ref} />);
    expect(ref.current).toBe(root(container));
  });

  test("a callback ref gets the span and null on unmount", () => {
    const seen: (HTMLSpanElement | null)[] = [];
    const collect = (node: HTMLSpanElement | null): void => {
      seen.push(node);
    };
    const view = bin.on("other", <ShortcutBadge keys="mod+k" ref={collect} />);
    view.unmount();
    expect(seen[0]?.tagName).toBe("SPAN");
    expect(seen.at(-1)).toBeNull();
  });
});

describe("modes and errors", () => {
  test.each(["bar", "inline", "disabled"] as const)("always renders in %s mode", (mode) => {
    const { container } = bin.on("other", <ShortcutBadge keys="mod+k" />, mode);
    expect(root(container)).not.toBeNull();
    expect(caps(container)).toEqual(["K"]);
  });

  test("invalid keys throw during render (caught by an error boundary)", () => {
    const errors: unknown[] = [];
    const original = console.error;
    console.error = () => {};
    try {
      bin.on(
        "other",
        <ErrorBoundary onError={(error) => errors.push(error)}>
          <ShortcutBadge keys="mod+" />
        </ErrorBoundary>,
      );
    } finally {
      console.error = original;
    }
    expect(errors).toHaveLength(1);
  });
});
