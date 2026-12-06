import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../dom";
import { cleanup } from "@testing-library/react";
import { StrictMode, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { createShortcutRegistry } from "../../src/core";
import type { HintMode, Platform, ShortcutEntry, ShortcutRegistry } from "../../src/core";
import { ShortcutProvider, useShortcuts } from "../../src/react";
import { HintModeProbe } from "../helpers/hint-mode-probe";
import { hydrateWithErrors } from "../helpers/hydrate-with-errors";
import { resetListenerState } from "../helpers/listener-state";
import { PlatformProbe } from "../helpers/platform-probe";
import { spyHintStorage } from "../helpers/spy-hint-storage";
import { stubNavigatorPlatform } from "../helpers/stub-platform";
import type { HydrationResult } from "../helpers/types/hydration-result";

// `console.error` spies cannot see hydration errors under Bun (React 19 reports them with `reportError`), so every
// test here collects them with `onRecoverableError`. The first describe proves the collector sees a real mismatch.
beforeAll(setupDom);
afterAll(cleanupDom);
beforeEach(resetListenerState);

const created: ShortcutRegistry[] = [];
const open: HydrationResult[] = [];
let restore: (() => void) | undefined;

afterEach(async () => {
  for (const view of open.splice(0)) await view.unmount();
  cleanup();
  for (const registry of created.splice(0)) registry.dispose();
  restore?.();
  restore = undefined;
  resetListenerState();
});

async function hydrate(server: ReactNode, client: ReactNode = server): Promise<HydrationResult> {
  const view = await hydrateWithErrors(server, client);
  open.push(view);
  return view;
}

function makeRegistry(options: { platform?: Platform; stored?: HintMode; throwGet?: boolean }) {
  const spy = spyHintStorage({ initial: options.stored, throwGet: options.throwGet });
  const registry = createShortcutRegistry({
    platform: options.platform,
    warnings: false,
    hintMode: { storage: spy.storage },
  });
  created.push(registry);
  return { registry, ...spy };
}

function under(registry: ShortcutRegistry, children: ReactNode) {
  return <ShortcutProvider registry={registry}>{children}</ShortcutProvider>;
}

function Label({ text }: { text: string }) {
  return <output>{text}</output>;
}

// A hook written the wrong way: its server snapshot is whatever the client will read, not a fixed default.
let naiveValue = "other";
function NaivePlatform() {
  const value = useSyncExternalStore(
    () => () => undefined,
    () => naiveValue,
    () => naiveValue,
  );
  return <output>{value}</output>;
}

describe("the hydration error collector", () => {
  test("sees a text mismatch between the server markup and the client tree", async () => {
    const view = await hydrate(<Label text="server" />, <Label text="client" />);
    expect(view.errors.length).toBeGreaterThan(0);
  });

  test("sees a mismatch caused by a hook that reads the client value in the hydration render", async () => {
    // The server markup was made while the value was "other"; the client then reads "mac" in the hydration render.
    naiveValue = "mac";
    const view = await hydrate(<Label text="other" />, <NaivePlatform />);
    expect(view.errors.length).toBeGreaterThan(0);
    naiveValue = "other";
  });

  test("stays empty when the server markup and the client tree agree", async () => {
    const view = await hydrate(<Label text="same" />);
    expect(view.errors).toEqual([]);
  });
});

describe("useHintMode with hydrateRoot", () => {
  test("hydrates the default first, with no recoverable error, then shows the stored mode", async () => {
    const { registry, calls } = makeRegistry({ stored: "inline" });
    const modes: string[] = [];
    const view = await hydrate(
      under(registry, <HintModeProbe onResult={(r) => modes.push(r[0])} />),
    );
    expect(view.html).toBe("<output>bar</output>");
    expect(modes[0]).toBe("bar");
    expect(view.errors).toEqual([]);
    expect(view.container.textContent).toBe("inline");
    expect(modes.at(-1)).toBe("inline");
    expect(calls.get).toBe(1);
  });

  test("with nothing stored it stays on bar and reads storage once", async () => {
    const { registry, calls } = makeRegistry({});
    const view = await hydrate(under(registry, <HintModeProbe />));
    expect(view.errors).toEqual([]);
    expect(view.container.textContent).toBe("bar");
    expect(calls.get).toBe(1);
  });

  test("garbage in storage and a throwing storage both leave bar with no error", async () => {
    const garbage = await hydrate(
      under(makeRegistry({ stored: "zzz" as HintMode }).registry, <HintModeProbe />),
    );
    expect(garbage.errors).toEqual([]);
    expect(garbage.container.textContent).toBe("bar");
    const broken = await hydrate(
      under(makeRegistry({ throwGet: true }).registry, <HintModeProbe />),
    );
    expect(broken.errors).toEqual([]);
    expect(broken.container.textContent).toBe("bar");
  });

  test("several components, StrictMode on the client: no error, one read, all show the stored mode", async () => {
    const { registry, calls } = makeRegistry({ stored: "disabled" });
    const tree = under(
      registry,
      <>
        <HintModeProbe />
        <HintModeProbe />
      </>,
    );
    const view = await hydrate(tree, <StrictMode>{tree}</StrictMode>);
    expect(view.errors).toEqual([]);
    expect([...view.container.querySelectorAll("output")].map((n) => n.textContent)).toEqual([
      "disabled",
      "disabled",
    ]);
    expect(calls.get).toBe(1);
  });

  test("a store that is already hydrated still hydrates a new root from the server mode", async () => {
    // The mode in the store is already the stored one, but the server markup always has the default: the
    // hydration render must read the server snapshot, not `getMode` (a mutation check found this gap).
    const { registry } = makeRegistry({ stored: "inline" });
    const first = await hydrate(under(registry, <HintModeProbe />));
    expect(first.container.textContent).toBe("inline");
    expect(registry.hintMode.getMode()).toBe("inline");
    const second = await hydrate(under(registry, <HintModeProbe />));
    expect(second.html).toBe("<output>bar</output>");
    expect(second.errors).toEqual([]);
    expect(second.container.textContent).toBe("inline");
  });

  test("a custom defaultMode is what the server prints and the client hydrates", async () => {
    const spy = spyHintStorage({ initial: "inline" });
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      hintMode: { storage: spy.storage, defaultMode: "disabled" },
    });
    created.push(registry);
    const view = await hydrate(under(registry, <HintModeProbe />));
    expect(view.html).toBe("<output>disabled</output>");
    expect(view.errors).toEqual([]);
    expect(view.container.textContent).toBe("inline");
  });
});

describe("usePlatform with hydrateRoot", () => {
  test("a Mac navigator: server markup says Ctrl, no recoverable error, then the real platform", async () => {
    restore = stubNavigatorPlatform("MacIntel");
    const { registry } = makeRegistry({});
    const seen: Platform[] = [];
    const view = await hydrate(under(registry, <PlatformProbe onValue={(p) => seen.push(p)} />));
    expect(view.html).toBe("<output>Ctrl+K</output>");
    expect(seen[0]).toBe("other");
    expect(view.errors).toEqual([]);
    expect(view.container.textContent).toBe("⌘K");
    expect(seen.at(-1)).toBe("mac");
  });

  test("an explicit mac platform option behaves the same", async () => {
    const { registry } = makeRegistry({ platform: "mac" });
    const view = await hydrate(under(registry, <PlatformProbe />));
    expect(view.html).toBe("<output>Ctrl+K</output>");
    expect(view.errors).toEqual([]);
    expect(view.container.textContent).toBe("⌘K");
  });

  test("a non-Mac navigator stays on Ctrl with no error", async () => {
    restore = stubNavigatorPlatform("Win32");
    const { registry } = makeRegistry({});
    const view = await hydrate(under(registry, <PlatformProbe />));
    expect(view.errors).toEqual([]);
    expect(view.container.textContent).toBe("Ctrl+K");
  });
});

describe("useShortcuts with hydrateRoot", () => {
  function List({ onSnapshot }: { onSnapshot?: (list: readonly ShortcutEntry[]) => void }) {
    const list = useShortcuts();
    onSnapshot?.(list);
    return <output>{list.map((entry) => entry.keys).join(",")}</output>;
  }

  test("the server prints an empty list, hydration has no error, then the real list shows", async () => {
    const { registry } = makeRegistry({});
    registry.register("a", () => {});
    registry.register("b", () => {});
    const seen: (readonly ShortcutEntry[])[] = [];
    const view = await hydrate(under(registry, <List onSnapshot={(list) => seen.push(list)} />));
    expect(view.html).toBe("<output></output>");
    expect(seen[0]).toHaveLength(0);
    expect(view.errors).toEqual([]);
    expect(view.container.textContent).toBe("b,a");
  });

  test("all three hooks together hydrate without an error and end with the real values", async () => {
    restore = stubNavigatorPlatform("MacIntel");
    const { registry } = makeRegistry({ stored: "inline" });
    registry.register("k", () => {});
    const tree = under(
      registry,
      <>
        <List />
        <HintModeProbe />
        <PlatformProbe />
      </>,
    );
    const view = await hydrate(tree, <StrictMode>{tree}</StrictMode>);
    expect(view.html).toBe("<output></output><output>bar</output><output>Ctrl+K</output>");
    expect(view.errors).toEqual([]);
    expect([...view.container.querySelectorAll("output")].map((n) => n.textContent)).toEqual([
      "k",
      "inline",
      "⌘K",
    ]);
  });
});
