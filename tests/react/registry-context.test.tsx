import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../dom";
import { act, cleanup, render } from "@testing-library/react";
import { useState } from "react";
import { getDefaultShortcutRegistry } from "../../src/core";
import type { ShortcutRegistry } from "../../src/core";
import { ShortcutProvider, useShortcutRegistry } from "../../src/react";
import { resetListenerState } from "../helpers/listener-state";
import { make } from "../helpers/make-registry";

beforeAll(setupDom);
afterAll(cleanupDom);
beforeEach(resetListenerState);
afterEach(() => {
  cleanup();
  resetListenerState();
});

/** Renders the registry seen by `useShortcutRegistry()` into `seen` on every render. */
function Probe({ seen }: { seen: ShortcutRegistry[] }) {
  seen.push(useShortcutRegistry());
  return null;
}

function last(seen: ShortcutRegistry[]): ShortcutRegistry {
  const value = seen[seen.length - 1];
  if (value === undefined) throw new Error("the probe did not render");
  return value;
}

describe("ShortcutProvider and useShortcutRegistry", () => {
  test("a hook under a provider gets the registry from the prop", () => {
    const registry = make();
    const seen: ShortcutRegistry[] = [];
    render(
      <ShortcutProvider registry={registry}>
        <Probe seen={seen} />
      </ShortcutProvider>,
    );
    expect(last(seen)).toBe(registry);
  });

  test("with no provider the hook returns the default registry", () => {
    const seen: ShortcutRegistry[] = [];
    render(<Probe seen={seen} />);
    expect(last(seen)).toBe(getDefaultShortcutRegistry());
  });

  test("nested providers: the innermost one wins and the outer one is back after it", () => {
    const outer = make();
    const inner = make();
    const beside: ShortcutRegistry[] = [];
    const inside: ShortcutRegistry[] = [];
    render(
      <ShortcutProvider registry={outer}>
        <Probe seen={beside} />
        <ShortcutProvider registry={inner}>
          <Probe seen={inside} />
        </ShortcutProvider>
      </ShortcutProvider>,
    );
    expect(last(inside)).toBe(inner);
    expect(last(beside)).toBe(outer);
  });

  test("two sibling providers keep their registries apart", () => {
    const a = make();
    const b = make();
    const seenA: ShortcutRegistry[] = [];
    const seenB: ShortcutRegistry[] = [];
    render(
      <>
        <ShortcutProvider registry={a}>
          <Probe seen={seenA} />
        </ShortcutProvider>
        <ShortcutProvider registry={b}>
          <Probe seen={seenB} />
        </ShortcutProvider>
      </>,
    );
    expect(last(seenA)).toBe(a);
    expect(last(seenB)).toBe(b);
  });

  test("the value is the same registry across re-renders", () => {
    const registry = make();
    const seen: ShortcutRegistry[] = [];
    let bump: () => void = () => {};
    function StatefulProbe() {
      const [, setCount] = useState(0);
      bump = () => setCount((count) => count + 1);
      seen.push(useShortcutRegistry());
      return null;
    }
    render(
      <ShortcutProvider registry={registry}>
        <StatefulProbe />
      </ShortcutProvider>,
    );
    act(() => bump());
    act(() => bump());
    expect(seen.length).toBeGreaterThanOrEqual(3);
    expect(new Set(seen).size).toBe(1);
    expect(seen[0]).toBe(registry);
  });

  test("changing the registry prop switches consumers to the new registry", () => {
    const first = make();
    const second = make();
    const seen: ShortcutRegistry[] = [];
    const tree = (registry: ShortcutRegistry) => (
      <ShortcutProvider registry={registry}>
        <Probe seen={seen} />
      </ShortcutProvider>
    );
    const { rerender } = render(tree(first));
    expect(last(seen)).toBe(first);
    rerender(tree(second));
    expect(last(seen)).toBe(second);
  });

  test("a registry does not leak to components rendered outside the provider", () => {
    const registry = make();
    const outside: ShortcutRegistry[] = [];
    render(
      <>
        <ShortcutProvider registry={registry}>{null}</ShortcutProvider>
        <Probe seen={outside} />
      </>,
    );
    expect(last(outside)).toBe(getDefaultShortcutRegistry());
  });

  test("renders no element of its own: children go straight into the container", () => {
    const { container } = render(
      <ShortcutProvider registry={make()}>
        <span data-testid="child">hello</span>
        plain text
      </ShortcutProvider>,
    );
    expect(container.innerHTML).toBe('<span data-testid="child">hello</span>plain text');
    expect(container.children).toHaveLength(1);
  });

  test("renders nothing for empty children", () => {
    const { container } = render(<ShortcutProvider registry={make()}>{null}</ShortcutProvider>);
    expect(container.innerHTML).toBe("");
  });

  test("using the hook adds no keydown listener by itself", () => {
    const seen: ShortcutRegistry[] = [];
    render(<Probe seen={seen} />);
    expect(last(seen).getShortcuts()).toHaveLength(0);
  });
});
