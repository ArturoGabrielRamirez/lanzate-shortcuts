import { cleanupDom, setupDom } from "../../dom";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { act } from "@testing-library/react";
import { StrictMode } from "react";
import type { ReactNode } from "react";
import { createShortcutRegistry } from "../../../src/core";
import type { HintMode, Platform, ShortcutRegistry } from "../../../src/core";
import { ShortcutBadge, ShortcutProvider, WithShortcut } from "../../../src/react";
import { hydrateWithErrors } from "../../helpers/hydrate-with-errors";
import { spyHintStorage } from "../../helpers/spy-hint-storage";
import type { HydrationResult } from "../../helpers/types/hydration-result";

beforeAll(setupDom);
afterAll(cleanupDom);

const open: HydrationResult[] = [];
const created: ShortcutRegistry[] = [];
afterEach(async () => {
  for (const view of open.splice(0)) await view.unmount();
  for (const registry of created.splice(0)) registry.dispose();
});

function makeRegistry(platform: Platform, stored?: HintMode): ShortcutRegistry {
  const spy = spyHintStorage({ initial: stored });
  const registry = createShortcutRegistry({
    platform,
    warnings: false,
    hintMode: { storage: spy.storage },
  });
  created.push(registry);
  return registry;
}

async function hydrate(registry: ShortcutRegistry, ui: ReactNode) {
  const view = await hydrateWithErrors(
    <ShortcutProvider registry={registry}>{ui}</ShortcutProvider>,
  );
  open.push(view);
  return view;
}

const save = <button type="button">Save</button>;
const hintOf = (view: HydrationResult) =>
  view.container.querySelector<HTMLElement>(".ls-with-shortcut__hint");

describe("WithShortcut hydration", () => {
  test("end, stored inline: server markup is the child, then the hint appears with no mismatch", async () => {
    const view = await hydrate(
      makeRegistry("other", "inline"),
      <WithShortcut keys="mod+k">{save}</WithShortcut>,
    );
    expect(view.html).toBe('<button type="button">Save</button>');
    expect(view.errors).toEqual([]);
    const shown = hintOf(view);
    expect(shown).not.toBeNull();
    expect(view.container.querySelector("button")?.getAttribute("aria-describedby")).toBe(
      shown?.id ?? "missing",
    );
    expect(view.container.querySelector("button")?.getAttribute("aria-keyshortcuts")).toBe(
      "Control+K",
    );
  });

  test("a Mac client shows the command sign after hydration with no mismatch", async () => {
    const view = await hydrate(
      makeRegistry("mac", "inline"),
      <WithShortcut keys="mod+k">{save}</WithShortcut>,
    );
    expect(view.errors).toEqual([]);
    expect(hintOf(view)?.querySelector('[data-slot="keys"]')?.textContent).toBe("⌘K");
    expect(view.container.querySelector("button")?.getAttribute("aria-keyshortcuts")).toBe(
      "Meta+K",
    );
  });

  test("stored bar or disabled: output stays exactly the child", async () => {
    for (const stored of ["bar", "disabled"] as const) {
      const view = await hydrate(
        makeRegistry("other", stored),
        <WithShortcut keys="mod+k">{save}</WithShortcut>,
      );
      expect(view.errors).toEqual([]);
      expect(view.container.innerHTML).toBe(view.html);
    }
  });

  test.each(["top-start", "top-end", "bottom-start", "bottom-end"] as const)(
    "corner %s, stored inline: wrapper kept from the server, badge added, no mismatch",
    async (corner) => {
      const view = await hydrate(
        makeRegistry("other", "inline"),
        <WithShortcut keys="mod+k" placement={corner}>
          {save}
        </WithShortcut>,
      );
      expect(view.html).toContain('data-slot="with-shortcut"');
      expect(view.html).not.toContain('data-slot="badge"');
      expect(view.errors).toEqual([]);
      const wrapperNode = view.container.querySelector('[data-slot="with-shortcut"]');
      expect(wrapperNode?.children).toHaveLength(2);
      expect(hintOf(view)?.getAttribute("data-slot")).toBe("badge");
    },
  );

  test("corner, stored disabled: the inert wrapper hydrates with no mismatch and no hint", async () => {
    const view = await hydrate(
      makeRegistry("other", "disabled"),
      <WithShortcut keys="mod+k" placement="top-end">
        {save}
      </WithShortcut>,
    );
    expect(view.errors).toEqual([]);
    expect(hintOf(view)).toBeNull();
    expect(view.container.innerHTML).toBe(view.html);
  });

  test("the hint id comes from useId: the same on every hydration of the same tree and different per call site", async () => {
    const tree = (
      <>
        <WithShortcut keys="mod+k">{save}</WithShortcut>
        <WithShortcut keys="mod+j" placement="top-end">
          <button type="button">Other</button>
        </WithShortcut>
      </>
    );
    const first = await hydrate(makeRegistry("other", "inline"), tree);
    const second = await hydrate(makeRegistry("other", "inline"), tree);
    const ids = (view: HydrationResult) =>
      [...view.container.querySelectorAll(".ls-with-shortcut__hint")].map((node) => node.id);
    expect(first.errors).toEqual([]);
    expect(second.errors).toEqual([]);
    expect(ids(first)).toHaveLength(2);
    expect(ids(first)[0]).not.toBe("");
    expect(ids(first)[0]).not.toBe(ids(first)[1]);
    expect(ids(second)).toEqual(ids(first));
  });

  test("the id stays the same after the mode leaves and returns to inline", async () => {
    const registry = makeRegistry("other", "inline");
    const view = await hydrate(registry, <WithShortcut keys="mod+k">{save}</WithShortcut>);
    const id = hintOf(view)?.id;
    act(() => registry.hintMode.setMode("bar"));
    expect(hintOf(view)).toBeNull();
    act(() => registry.hintMode.setMode("inline"));
    expect(hintOf(view)?.id).toBe(id ?? "missing");
  });

  test("StrictMode on the client: no error, the hint and the attributes are present", async () => {
    const registry = makeRegistry("other", "inline");
    const ui = <WithShortcut keys="mod+k">{save}</WithShortcut>;
    const view = await hydrateWithErrors(
      <ShortcutProvider registry={registry}>{ui}</ShortcutProvider>,
      <StrictMode>
        <ShortcutProvider registry={registry}>{ui}</ShortcutProvider>
      </StrictMode>,
    );
    open.push(view);
    expect(view.errors).toEqual([]);
    expect(view.container.querySelector("button")?.getAttribute("aria-describedby")).toBe(
      hintOf(view)?.id ?? "missing",
    );
  });
});

describe("ShortcutBadge hydration", () => {
  test("server name is Ctrl + K; a Mac client switches to the command sign with no mismatch", async () => {
    const view = await hydrate(makeRegistry("mac"), <ShortcutBadge keys="mod+k" />);
    expect(view.html).toContain('aria-label="Ctrl + K"');
    expect(view.errors).toEqual([]);
    const badge = view.container.querySelector('[data-slot="badge"]');
    expect(badge?.getAttribute("aria-label")).toBe("⌘ + K");
    expect(badge?.getAttribute("title")).toBe("⌘ + K");
  });
});
