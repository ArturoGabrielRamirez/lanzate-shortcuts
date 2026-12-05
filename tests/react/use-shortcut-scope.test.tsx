import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../dom";
import { cleanup, render } from "@testing-library/react";
import { StrictMode } from "react";
import type { ReactNode } from "react";
import { getDefaultShortcutRegistry } from "../../src/core";
import type { ShortcutRegistry } from "../../src/core";
import { ShortcutProvider } from "../../src/react";
import { countNotifications } from "../helpers/count-notifications";
import { keydown } from "../helpers/keydown";
import { resetListenerState } from "../helpers/listener-state";
import { ScopeProbe, Shortcut } from "../helpers/shortcut-probes";
import { disposeTracked, makeTracked } from "../helpers/track-registry";

beforeAll(setupDom);
afterAll(cleanupDom);
beforeEach(resetListenerState);
afterEach(() => {
  cleanup();
  disposeTracked();
  resetListenerState();
});

function under(registry: ShortcutRegistry, children: ReactNode) {
  return <ShortcutProvider registry={registry}>{children}</ShortcutProvider>;
}

describe("useShortcutScope: push and pop", () => {
  test("pushes the scope on mount and pops it on unmount", () => {
    const registry = makeTracked();
    const view = render(under(registry, <ScopeProbe scope="panel" />));
    expect(registry.getActiveScopes()).toEqual(["panel", "global"]);
    view.unmount();
    expect(registry.getActiveScopes()).toEqual(["global"]);
  });

  test("a re-render with the same scope does not push again or notify", () => {
    const registry = makeTracked();
    const view = render(under(registry, <ScopeProbe scope="panel" />));
    const notifications = countNotifications(registry);
    view.rerender(under(registry, <ScopeProbe scope="panel" />));
    expect(notifications.count).toBe(0);
  });

  test("active toggles the push and the pop, and each change notifies once", () => {
    const registry = makeTracked();
    const notifications = countNotifications(registry);
    const tree = (active: boolean) =>
      under(registry, <ScopeProbe scope="panel" options={{ active }} />);
    const view = render(tree(false));
    expect(registry.getActiveScopes()).toEqual(["global"]);
    expect(notifications.count).toBe(0);
    view.rerender(tree(true));
    expect(registry.getActiveScopes()).toEqual(["panel", "global"]);
    expect(notifications.count).toBe(1);
    view.rerender(tree(false));
    expect(registry.getActiveScopes()).toEqual(["global"]);
    expect(notifications.count).toBe(2);
  });

  test("changing the scope id pops the old scope and pushes the new one", () => {
    const registry = makeTracked();
    const view = render(under(registry, <ScopeProbe scope="one" />));
    view.rerender(under(registry, <ScopeProbe scope="two" />));
    expect(registry.getActiveScopes()).toEqual(["two", "global"]);
  });

  test("StrictMode leaves the scope pushed once: unmounting really removes it", () => {
    const registry = makeTracked();
    const view = render(<StrictMode>{under(registry, <ScopeProbe scope="panel" />)}</StrictMode>);
    expect(registry.getActiveScopes()).toEqual(["panel", "global"]);
    view.unmount();
    expect(registry.getActiveScopes()).toEqual(["global"]);
  });

  test("without a provider the scope goes to the default registry", () => {
    const view = render(<ScopeProbe scope="panel" />);
    expect(getDefaultShortcutRegistry().getActiveScopes()).toEqual(["panel", "global"]);
    view.unmount();
    expect(getDefaultShortcutRegistry().getActiveScopes()).toEqual(["global"]);
  });
});

describe("useShortcutScope: nested scopes", () => {
  test("an inner scope sits on top of the outer one and is popped first", () => {
    const registry = makeTracked();
    const tree = (inner: boolean) =>
      under(
        registry,
        <>
          <ScopeProbe scope="outer" />
          {inner ? <ScopeProbe scope="inner" /> : null}
        </>,
      );
    const view = render(tree(true));
    expect(registry.getActiveScopes()).toEqual(["inner", "outer", "global"]);
    view.rerender(tree(false));
    expect(registry.getActiveScopes()).toEqual(["outer", "global"]);
  });

  test("the same combination in the inner scope wins over the outer scope", () => {
    const registry = makeTracked();
    const log: string[] = [];
    render(
      under(
        registry,
        <>
          <ScopeProbe scope="outer" />
          <ScopeProbe scope="inner" />
          <Shortcut keys="k" options={{ scope: "outer" }} onPress={() => log.push("outer")} />
          <Shortcut keys="k" options={{ scope: "inner" }} onPress={() => log.push("inner")} />
        </>,
      ),
    );
    keydown({ key: "k", code: "KeyK" });
    expect(log).toEqual(["inner"]);
  });
});

describe("useShortcutScope: exclusive modal", () => {
  function Page({ log, open }: { log: string[]; open: boolean }) {
    return (
      <>
        <Shortcut keys="k" onPress={() => log.push("page")} />
        {open ? <Modal log={log} /> : null}
      </>
    );
  }
  function Modal({ log }: { log: string[] }) {
    return (
      <>
        <ScopeProbe scope="modal" options={{ exclusive: true }} />
        <Shortcut keys="m" options={{ scope: "modal" }} onPress={() => log.push("modal")} />
      </>
    );
  }
  const press = (key: string) => keydown({ key, code: `Key${key.toUpperCase()}` });

  for (const strict of [false, true]) {
    test(`an open modal blocks page shortcuts and closing it restores them (StrictMode ${strict})`, () => {
      const registry = makeTracked();
      const log: string[] = [];
      const tree = (open: boolean) => {
        const content = under(registry, <Page log={log} open={open} />);
        return strict ? <StrictMode>{content}</StrictMode> : content;
      };
      const view = render(tree(false));
      press("k");
      expect(log).toEqual(["page"]);

      view.rerender(tree(true));
      expect(registry.getActiveShortcuts().map((entry) => entry.keys)).toEqual(["m"]);
      const blocked = press("k");
      expect(blocked.defaultPrevented).toBe(false);
      press("m");
      expect(log).toEqual(["page", "modal"]);

      view.rerender(tree(false));
      expect(registry.getActiveScopes()).toEqual(["global"]);
      press("k");
      press("m");
      expect(log).toEqual(["page", "modal", "page"]);
    });
  }

  test("toggling exclusive on a live scope starts and stops the block", () => {
    const registry = makeTracked();
    const log: string[] = [];
    const tree = (exclusive: boolean) =>
      under(
        registry,
        <>
          <ScopeProbe scope="modal" options={{ exclusive }} />
          <Shortcut keys="k" onPress={() => log.push("page")} />
        </>,
      );
    const view = render(tree(false));
    keydown({ key: "k", code: "KeyK" });
    view.rerender(tree(true));
    keydown({ key: "k", code: "KeyK" });
    view.rerender(tree(false));
    keydown({ key: "k", code: "KeyK" });
    expect(log).toEqual(["page", "page"]);
  });
});
