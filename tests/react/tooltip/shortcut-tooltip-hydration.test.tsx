import { cleanupDom, setupDom } from "../../dom";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { createShortcutRegistry } from "../../../src/core";
import type { Platform } from "../../../src/core";
import { ShortcutProvider, ShortcutTooltip } from "../../../src/react";
import { hydrateWithErrors } from "../../helpers/hydrate-with-errors";
import type { HydrationResult } from "../../helpers/types/hydration-result";

beforeAll(setupDom);
afterAll(cleanupDom);

const open: HydrationResult[] = [];
afterEach(async () => {
  for (const view of open.splice(0)) await view.unmount();
});

describe("ShortcutTooltip hydration", () => {
  async function hydrate(platform: Platform) {
    const registry = createShortcutRegistry({ platform, warnings: false });
    const view = await hydrateWithErrors(
      <ShortcutProvider registry={registry}>
        <ShortcutTooltip label="Save file" keys="mod+s">
          <button type="button">Save</button>
        </ShortcutTooltip>
      </ShortcutProvider>,
    );
    open.push(view);
    return { view, registry };
  }

  test("the closed server markup hydrates with no mismatch and stays closed", async () => {
    const { view, registry } = await hydrate("other");
    expect(view.errors).toEqual([]);
    const tip = view.container.querySelector<HTMLElement>('[role="tooltip"]');
    expect(tip?.hidden).toBe(true);
    expect(view.container.querySelector("button")?.getAttribute("aria-describedby")).toBe(tip?.id);
    expect(view.container.querySelector('[data-slot="tooltip"]')?.getAttribute("data-state")).toBe(
      "closed",
    );
    registry.dispose();
  });

  test("a Mac client hydrates with no error; the keys switch to the command sign after hydration", async () => {
    const { view, registry } = await hydrate("mac");
    expect(view.errors).toEqual([]);
    expect(view.container.querySelector('[data-slot="keys"]')?.textContent).toBe("⌘S");
    registry.dispose();
  });

  test("the ids the server printed are the ids the client keeps", async () => {
    const { view, registry } = await hydrate("other");
    const serverId = /role="tooltip"/.test(view.html)
      ? (/id="([^"]+)"[^>]*role="tooltip"|role="tooltip"[^>]*id="([^"]+)"/.exec(view.html) ?? [])
      : [];
    const id = serverId[1] ?? serverId[2];
    expect(view.container.querySelector('[role="tooltip"]')?.id).toBe(id ?? "missing");
    registry.dispose();
  });
});
