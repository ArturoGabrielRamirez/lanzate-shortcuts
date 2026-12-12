import { cleanupDom, setupDom } from "../../dom";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { createShortcutRegistry } from "../../../src/core";
import type { HintMode } from "../../../src/core";
import { ShortcutModeToggle, ShortcutProvider } from "../../../src/react";
import { hydrateWithErrors } from "../../helpers/hydrate-with-errors";
import { spyHintStorage } from "../../helpers/spy-hint-storage";
import type { HydrationResult } from "../../helpers/types/hydration-result";

beforeAll(setupDom);
afterAll(cleanupDom);

const open: HydrationResult[] = [];
afterEach(async () => {
  for (const view of open.splice(0)) await view.unmount();
});

describe("ShortcutModeToggle hydration", () => {
  async function hydrate(stored: HintMode) {
    const spy = spyHintStorage({ initial: stored });
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      hintMode: { storage: spy.storage },
    });
    const view = await hydrateWithErrors(
      <ShortcutProvider registry={registry}>
        <ShortcutModeToggle labels={{ bar: "Bar", inline: "Inline", disabled: "Off" }} />
      </ShortcutProvider>,
    );
    open.push(view);
    return { view, registry };
  }

  test("the server renders the default mode and a stored mode shows after hydration, with no mismatch", async () => {
    const { view, registry } = await hydrate("inline");
    expect(view.html).toContain('data-active-mode="bar"');
    expect(view.errors).toEqual([]);
    const root = view.container.querySelector('[data-slot="mode-toggle"]');
    expect(root?.getAttribute("data-active-mode")).toBe("inline");
    expect(
      view.container.querySelector('[data-option="inline"]')?.getAttribute("aria-pressed"),
    ).toBe("true");
    expect(view.container.querySelectorAll("[data-active]")).toHaveLength(1);
    registry.dispose();
  });

  test("a stored disabled mode hydrates with no error and the toggle stays rendered", async () => {
    const { view, registry } = await hydrate("disabled");
    expect(view.errors).toEqual([]);
    expect(view.container.querySelector('[data-active-mode="disabled"]')).not.toBeNull();
    registry.dispose();
  });

  test("the default stored mode hydrates with no error and no change", async () => {
    const { view, registry } = await hydrate("bar");
    expect(view.errors).toEqual([]);
    expect(view.container.querySelector('[data-active-mode="bar"]')).not.toBeNull();
    registry.dispose();
  });
});
