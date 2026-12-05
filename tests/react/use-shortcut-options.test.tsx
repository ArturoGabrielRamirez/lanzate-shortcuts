import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  spyOn,
  test,
} from "bun:test";
import { cleanupDom, setupDom } from "../dom";
import { cleanup, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { isShortcutParseError } from "../../src/core";
import type { ShortcutEntry, ShortcutOptions, ShortcutRegistry } from "../../src/core";
import { ShortcutProvider } from "../../src/react";
import { countNotifications } from "../helpers/count-notifications";
import { ErrorBoundary } from "../helpers/error-boundary";
import { keydown } from "../helpers/keydown";
import { getListenerState, resetListenerState } from "../helpers/listener-state";
import { Shortcut } from "../helpers/shortcut-probes";
import { disposeTracked, makeTracked } from "../helpers/track-registry";

beforeAll(setupDom);
afterAll(cleanupDom);
beforeEach(resetListenerState);
afterEach(() => {
  cleanup();
  disposeTracked();
  resetListenerState();
});

function under(registry: ShortcutRegistry, keys: string, options: ShortcutOptions = {}): ReactNode {
  return (
    <ShortcutProvider registry={registry}>
      <Shortcut keys={keys} options={options} />
    </ShortcutProvider>
  );
}

function only(registry: ShortcutRegistry): ShortcutEntry {
  const entries = registry.getShortcuts();
  expect(entries).toHaveLength(1);
  return entries[0] as ShortcutEntry;
}

interface OptionCase {
  name: string;
  before: ShortcutOptions;
  after: ShortcutOptions;
  read: (entry: ShortcutEntry) => unknown;
  expectedBefore: unknown;
  expectedAfter: unknown;
}

const OPTION_CASES: OptionCase[] = [
  {
    name: "label",
    before: { label: "Open" },
    after: { label: "Close" },
    read: (entry) => entry.label,
    expectedBefore: "Open",
    expectedAfter: "Close",
  },
  {
    name: "enabled",
    before: { enabled: true },
    after: { enabled: false },
    read: (entry) => entry.enabled,
    expectedBefore: true,
    expectedAfter: false,
  },
  {
    name: "enableInInputs",
    before: { enableInInputs: false },
    after: { enableInInputs: true },
    read: (entry) => entry.enableInInputs,
    expectedBefore: false,
    expectedAfter: true,
  },
  {
    name: "preventDefault",
    before: { preventDefault: true },
    after: { preventDefault: false },
    read: (entry) => entry.preventDefault,
    expectedBefore: true,
    expectedAfter: false,
  },
  {
    name: "allowRepeat",
    before: { allowRepeat: false },
    after: { allowRepeat: true },
    read: (entry) => entry.allowRepeat,
    expectedBefore: false,
    expectedAfter: true,
  },
  {
    name: "ignoreWhenFocusWithin",
    before: { ignoreWhenFocusWithin: [".a"] },
    after: { ignoreWhenFocusWithin: [".b"] },
    read: (entry) => entry.ignoreWhenFocusWithin,
    expectedBefore: [".a"],
    expectedAfter: [".b"],
  },
];

describe("useShortcut: options go through update", () => {
  for (const item of OPTION_CASES) {
    test(`${item.name}: a real change keeps the id and notifies once; the same value does not notify`, () => {
      const registry = makeTracked();
      const view = render(under(registry, "k", item.before));
      const id = only(registry).id;
      expect(item.read(only(registry))).toEqual(item.expectedBefore);
      const notifications = countNotifications(registry);

      view.rerender(under(registry, "k", item.after));
      expect(only(registry).id).toBe(id);
      expect(item.read(only(registry))).toEqual(item.expectedAfter);
      expect(notifications.count).toBe(1);

      view.rerender(under(registry, "k", { ...item.after }));
      expect(notifications.count).toBe(1);
    });
  }

  test("removing an option resets it to its default", () => {
    const registry = makeTracked();
    const view = render(under(registry, "k", { label: "Open", allowRepeat: true }));
    const id = only(registry).id;
    view.rerender(under(registry, "k"));
    expect(only(registry)).toMatchObject({ id, label: undefined, allowRepeat: false });
  });

  test("the first registration already has every option (no later update needed)", () => {
    const registry = makeTracked();
    render(
      under(registry, "k", {
        label: "Open",
        enabled: false,
        enableInInputs: true,
        preventDefault: false,
        allowRepeat: true,
        ignoreWhenFocusWithin: ".panel",
      }),
    );
    expect(only(registry)).toMatchObject({
      label: "Open",
      enabled: false,
      enableInInputs: true,
      preventDefault: false,
      allowRepeat: true,
      ignoreWhenFocusWithin: [".panel"],
    });
  });
});

describe("useShortcut: ignoreWhenFocusWithin is compared by value", () => {
  test("a new array with the same selectors on every render causes no notification", () => {
    const registry = makeTracked();
    const view = render(under(registry, "k", { ignoreWhenFocusWithin: [".a", ".b"] }));
    const before = only(registry);
    const notifications = countNotifications(registry);
    for (let index = 0; index < 3; index += 1) {
      view.rerender(under(registry, "k", { ignoreWhenFocusWithin: [".a", ".b"] }));
    }
    expect(notifications.count).toBe(0);
    expect(only(registry)).toBe(before);
  });

  test('"x" and ["x"] are the same value', () => {
    const registry = makeTracked();
    const view = render(under(registry, "k", { ignoreWhenFocusWithin: ".x" }));
    const notifications = countNotifications(registry);
    view.rerender(under(registry, "k", { ignoreWhenFocusWithin: [".x"] }));
    expect(notifications.count).toBe(0);
  });

  test("the selectors really stop the shortcut, and removing them lets it fire again", () => {
    const registry = makeTracked();
    let calls = 0;
    const onPress = () => {
      calls += 1;
    };
    const panel = document.createElement("div");
    panel.className = "panel";
    const child = document.createElement("span");
    panel.append(child);
    document.body.append(panel);
    const view = render(
      <ShortcutProvider registry={registry}>
        <Shortcut keys="k" onPress={onPress} options={{ ignoreWhenFocusWithin: [".panel"] }} />
      </ShortcutProvider>,
    );
    keydown({ key: "k", code: "KeyK" }, child);
    expect(calls).toBe(0);
    view.rerender(
      <ShortcutProvider registry={registry}>
        <Shortcut keys="k" onPress={onPress} />
      </ShortcutProvider>,
    );
    keydown({ key: "k", code: "KeyK" }, child);
    expect(calls).toBe(1);
    panel.remove();
  });
});

describe("useShortcut: keys, scope and matchBy re-register", () => {
  const changes: {
    name: string;
    first: [string, ShortcutOptions];
    next: [string, ShortcutOptions];
  }[] = [
    { name: "keys", first: ["k", {}], next: ["j", {}] },
    { name: "scope", first: ["k", { scope: "one" }], next: ["k", { scope: "two" }] },
    { name: "matchBy", first: ["k", { matchBy: "key" }], next: ["k", { matchBy: "code" }] },
  ];
  for (const change of changes) {
    test(`a change of ${change.name} gives a new id and a higher order, and still one entry`, () => {
      const registry = makeTracked();
      const view = render(under(registry, ...change.first));
      const before = only(registry);
      view.rerender(under(registry, ...change.next));
      const after = only(registry);
      expect(after.id).not.toBe(before.id);
      expect(after.order).toBeGreaterThan(before.order);
    });
  }

  test("the new keys are what fires after a change", () => {
    const registry = makeTracked();
    const calls: string[] = [];
    const render1 = (keys: string) => (
      <ShortcutProvider registry={registry}>
        <Shortcut keys={keys} onPress={(event) => calls.push(event.key)} />
      </ShortcutProvider>
    );
    const view = render(render1("k"));
    view.rerender(render1("j"));
    keydown({ key: "k", code: "KeyK" });
    keydown({ key: "j", code: "KeyJ" });
    expect(calls).toEqual(["j"]);
  });
});

describe("useShortcut: invalid keys", () => {
  function catching(registry: ShortcutRegistry, keys: string, errors: unknown[]): ReactNode {
    return (
      <ErrorBoundary onError={(error) => errors.push(error)}>
        <ShortcutProvider registry={registry}>
          <Shortcut keys={keys} />
        </ShortcutProvider>
      </ErrorBoundary>
    );
  }

  test("throws a ShortcutParseError from the effect; the boundary sees it and nothing stays registered", () => {
    const quiet = spyOn(console, "error").mockImplementation(() => {});
    const registry = makeTracked();
    const errors: unknown[] = [];
    render(catching(registry, "mod+,", errors));
    expect(errors).toHaveLength(1);
    expect(isShortcutParseError(errors[0])).toBe(true);
    expect((errors[0] as Error).message).toContain("comma");
    expect(registry.getShortcuts()).toEqual([]);
    expect(getListenerState()?.target).toBeUndefined();
    quiet.mockRestore();
  });

  test("a key sequence string is rejected the same way", () => {
    const quiet = spyOn(console, "error").mockImplementation(() => {});
    const errors: unknown[] = [];
    render(catching(makeTracked(), "g i", errors));
    expect(isShortcutParseError(errors[0])).toBe(true);
    quiet.mockRestore();
  });

  test("changing valid keys to invalid keys removes the old entry before the error", () => {
    const quiet = spyOn(console, "error").mockImplementation(() => {});
    const registry = makeTracked();
    const errors: unknown[] = [];
    const view = render(catching(registry, "k", errors));
    expect(registry.getShortcuts()).toHaveLength(1);
    view.rerender(catching(registry, "mod+,", errors));
    expect(isShortcutParseError(errors[0])).toBe(true);
    expect(registry.getShortcuts()).toEqual([]);
    quiet.mockRestore();
  });
});
