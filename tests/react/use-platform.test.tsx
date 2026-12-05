import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../dom";
import { act, cleanup, render } from "@testing-library/react";
import { StrictMode } from "react";
import type { ReactNode } from "react";
import { createShortcutRegistry, getDefaultShortcutRegistry } from "../../src/core";
import type { Platform, ShortcutRegistry } from "../../src/core";
import { ShortcutProvider } from "../../src/react";
import { resetListenerState } from "../helpers/listener-state";
import { PlatformProbe } from "../helpers/platform-probe";
import { stubNavigatorPlatform } from "../helpers/stub-platform";

beforeAll(setupDom);
afterAll(cleanupDom);
beforeEach(resetListenerState);

const created: ShortcutRegistry[] = [];
let restore: (() => void) | undefined;

afterEach(() => {
  cleanup();
  for (const registry of created.splice(0)) registry.dispose();
  restore?.();
  restore = undefined;
  resetListenerState();
});

function makeWith(platform?: Platform): ShortcutRegistry {
  const registry = createShortcutRegistry({ platform, warnings: false });
  created.push(registry);
  return registry;
}

function under(registry: ShortcutRegistry, children: ReactNode) {
  return <ShortcutProvider registry={registry}>{children}</ShortcutProvider>;
}

function text(container: HTMLElement): string {
  return container.querySelector("output")?.textContent ?? "";
}

describe("usePlatform in a client-only root", () => {
  test("an explicit platform option is shown from the first render", () => {
    const seen: Platform[] = [];
    const { container } = render(
      under(makeWith("mac"), <PlatformProbe onValue={(p) => seen.push(p)} />),
    );
    expect(seen[0]).toBe("mac");
    expect(text(container)).toBe("⌘K");
  });

  test("the option other shows Ctrl even with a Mac navigator", () => {
    restore = stubNavigatorPlatform("MacIntel");
    const { container } = render(under(makeWith("other"), <PlatformProbe />));
    expect(text(container)).toBe("Ctrl+K");
  });

  test("a Mac navigator without the option shows the real platform on the first render", () => {
    restore = stubNavigatorPlatform("MacIntel");
    const seen: Platform[] = [];
    const { container } = render(
      under(makeWith(), <PlatformProbe onValue={(p) => seen.push(p)} />),
    );
    expect(seen[0]).toBe("mac");
    expect(text(container)).toBe("⌘K");
  });

  test("a non-Mac navigator without the option shows other", () => {
    restore = stubNavigatorPlatform("Win32");
    const { container } = render(under(makeWith(), <PlatformProbe />));
    expect(text(container)).toBe("Ctrl+K");
  });

  test("iPhone and iPad platforms count as mac", () => {
    for (const value of ["iPhone", "iPad"]) {
      restore = stubNavigatorPlatform(value);
      const { container, unmount } = render(under(makeWith(), <PlatformProbe />));
      expect(text(container)).toBe("⌘K");
      unmount();
      restore();
    }
    restore = undefined;
  });

  test("the value matches registry.getPlatform()", () => {
    const registry = makeWith("mac");
    let seen: Platform | undefined;
    render(under(registry, <PlatformProbe onValue={(p) => (seen = p)} />));
    expect(seen).toBe(registry.getPlatform());
  });

  test("with no provider it uses the default registry's platform", () => {
    let seen: Platform | undefined;
    render(<PlatformProbe onValue={(p) => (seen = p)} />);
    expect(seen).toBe(getDefaultShortcutRegistry().getPlatform());
  });

  test("a re-render does not change the value and does not loop in StrictMode", () => {
    const registry = makeWith("mac");
    let renders = 0;
    const view = render(
      <StrictMode>{under(registry, <PlatformProbe onValue={() => (renders += 1)} />)}</StrictMode>,
    );
    view.rerender(
      <StrictMode>{under(registry, <PlatformProbe onValue={() => (renders += 1)} />)}</StrictMode>,
    );
    expect(text(view.container)).toBe("⌘K");
    expect(renders).toBeLessThan(10);
  });

  test("swapping the registry swaps the platform", () => {
    const view = render(under(makeWith("mac"), <PlatformProbe />));
    expect(text(view.container)).toBe("⌘K");
    view.rerender(under(makeWith("other"), <PlatformProbe />));
    expect(text(view.container)).toBe("Ctrl+K");
    view.rerender(under(makeWith("mac"), <PlatformProbe />));
    expect(text(view.container)).toBe("⌘K");
  });

  test("two components with different registries show their own platform", () => {
    const { container } = render(
      <>
        {under(makeWith("mac"), <PlatformProbe />)}
        {under(makeWith("other"), <PlatformProbe />)}
      </>,
    );
    expect([...container.querySelectorAll("output")].map((node) => node.textContent)).toEqual([
      "⌘K",
      "Ctrl+K",
    ]);
  });

  test("the platform does not change while mounted, even after registry activity", () => {
    const registry = makeWith("mac");
    const { container } = render(under(registry, <PlatformProbe />));
    act(() => {
      registry.pushScope("x")();
    });
    expect(text(container)).toBe("⌘K");
  });
});
