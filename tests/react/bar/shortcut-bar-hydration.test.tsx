import { cleanupDom, setupDom } from "../../dom";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { createShortcutRegistry } from "../../../src/core";
import type { HintMode } from "../../../src/core";
import { ShortcutBar, ShortcutProvider } from "../../../src/react";
import { hydrateWithErrors } from "../../helpers/hydrate-with-errors";
import { spyHintStorage } from "../../helpers/spy-hint-storage";
import type { HydrationResult } from "../../helpers/types/hydration-result";

beforeAll(setupDom);
afterAll(cleanupDom);

const open: HydrationResult[] = [];
afterEach(async () => {
  for (const view of open.splice(0)) await view.unmount();
});

describe("ShortcutBar hydration", () => {
  async function hydrate(stored: HintMode) {
    const spy = spyHintStorage({ initial: stored });
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      hintMode: { storage: spy.storage },
    });
    registry.register("mod+s", () => {}, { label: "Save" });
    const view = await hydrateWithErrors(
      <ShortcutProvider registry={registry}>
        <ShortcutBar label="Quick keys" />
      </ShortcutProvider>,
    );
    open.push(view);
    return { view, registry };
  }

  test("the server renders nothing and the stored bar mode shows the bar after hydration, with no mismatch", async () => {
    const { view, registry } = await hydrate("bar");
    expect(view.html).toBe("");
    expect(view.errors).toEqual([]);
    const root = view.container.querySelector('[data-slot="bar"]');
    expect(root).not.toBeNull();
    expect(root?.getAttribute("aria-labelledby")).toBe(
      view.container.querySelector('[data-slot="bar-label"]')?.id ?? "missing",
    );
    expect(view.container.querySelector('[data-slot="bar-entry-label"]')?.textContent).toBe("Save");
    registry.dispose();
  });

  test("a stored inline mode hydrates with no error and the bar stays absent", async () => {
    const { view, registry } = await hydrate("inline");
    expect(view.errors).toEqual([]);
    expect(view.container.querySelector('[data-slot="bar"]')).toBeNull();
    registry.dispose();
  });

  test("a stored disabled mode hydrates with no error and the bar stays absent", async () => {
    const { view, registry } = await hydrate("disabled");
    expect(view.errors).toEqual([]);
    expect(view.container.querySelector('[data-slot="bar"]')).toBeNull();
    registry.dispose();
  });
});
