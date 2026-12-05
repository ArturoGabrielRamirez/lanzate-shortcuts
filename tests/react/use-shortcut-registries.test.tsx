import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../dom";
import { cleanup, render } from "@testing-library/react";
import type { ShortcutRegistry } from "../../src/core";
import { ShortcutProvider } from "../../src/react";
import { keydown } from "../helpers/keydown";
import { resetListenerState } from "../helpers/listener-state";
import { ScopeProbe, Shortcut } from "../helpers/shortcut-probes";
import { spyKeydown } from "../helpers/spy-keydown";
import { disposeTracked, makeTracked } from "../helpers/track-registry";

beforeAll(setupDom);
afterAll(cleanupDom);
beforeEach(resetListenerState);
afterEach(() => {
  cleanup();
  disposeTracked();
  resetListenerState();
});

describe("useShortcut and useShortcutScope with several registries", () => {
  test("two providers with different registries keep entries and scopes apart", () => {
    const a = makeTracked();
    const b = makeTracked();
    const log: string[] = [];
    render(
      <>
        <ShortcutProvider registry={a}>
          <ScopeProbe scope="only-a" />
          <Shortcut keys="a" onPress={() => log.push("a")} />
        </ShortcutProvider>
        <ShortcutProvider registry={b}>
          <Shortcut keys="b" onPress={() => log.push("b")} />
        </ShortcutProvider>
      </>,
    );
    expect(a.getShortcuts().map((entry) => entry.keys)).toEqual(["a"]);
    expect(b.getShortcuts().map((entry) => entry.keys)).toEqual(["b"]);
    expect(a.getActiveScopes()).toEqual(["only-a", "global"]);
    expect(b.getActiveScopes()).toEqual(["global"]);
    keydown({ key: "a", code: "KeyA" });
    keydown({ key: "b", code: "KeyB" });
    expect(log).toEqual(["a", "b"]);
  });

  test("the same combination in two registries: the first attached registry that consumes wins", () => {
    const a = makeTracked();
    const b = makeTracked();
    const log: string[] = [];
    render(
      <>
        <ShortcutProvider registry={a}>
          <Shortcut keys="k" onPress={() => log.push("a")} />
        </ShortcutProvider>
        <ShortcutProvider registry={b}>
          <Shortcut keys="k" onPress={() => log.push("b")} />
        </ShortcutProvider>
      </>,
    );
    keydown({ key: "k", code: "KeyK" });
    expect(log).toEqual(["a"]);
  });

  test("an exclusive scope in one registry does not block the other registry", () => {
    const a = makeTracked();
    const b = makeTracked();
    const log: string[] = [];
    render(
      <>
        <ShortcutProvider registry={a}>
          <ScopeProbe scope="modal" options={{ exclusive: true }} />
          <Shortcut keys="a" onPress={() => log.push("a")} />
        </ShortcutProvider>
        <ShortcutProvider registry={b}>
          <Shortcut keys="b" onPress={() => log.push("b")} />
        </ShortcutProvider>
      </>,
    );
    keydown({ key: "a", code: "KeyA" });
    keydown({ key: "b", code: "KeyB" });
    expect(log).toEqual(["b"]);
  });

  test("swapping the registry moves the entry and the scope, and keeps one net listener", () => {
    const a = makeTracked();
    const b = makeTracked();
    const spy = spyKeydown(document);
    const log: string[] = [];
    const tree = (registry: ShortcutRegistry) => (
      <ShortcutProvider registry={registry}>
        <ScopeProbe scope="panel" />
        <Shortcut keys="k" onPress={() => log.push("k")} />
      </ShortcutProvider>
    );
    const view = render(tree(a));
    expect(a.getShortcuts()).toHaveLength(1);
    view.rerender(tree(b));
    expect(a.getShortcuts()).toEqual([]);
    expect(a.getActiveScopes()).toEqual(["global"]);
    expect(b.getShortcuts()).toHaveLength(1);
    expect(b.getActiveScopes()).toEqual(["panel", "global"]);
    expect(spy.adds() - spy.removes()).toBe(1);
    keydown({ key: "k", code: "KeyK" });
    expect(log).toEqual(["k"]);
    view.unmount();
    expect(b.getShortcuts()).toEqual([]);
    expect(spy.adds() - spy.removes()).toBe(0);
    spy.restore();
  });
});
