import { cleanupDom, setupDom } from "../../dom";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { createShortcutRegistry } from "../../../src/core";
import type { HintMode } from "../../../src/core";
import { ShortcutModeCycle, ShortcutModeSelect, ShortcutProvider } from "../../../src/react";
import { hydrateWithErrors } from "../../helpers/hydrate-with-errors";
import { spyHintStorage } from "../../helpers/spy-hint-storage";
import type { HydrationResult } from "../../helpers/types/hydration-result";

beforeAll(setupDom);
afterAll(cleanupDom);

const open: HydrationResult[] = [];
afterEach(async () => {
  for (const view of open.splice(0)) await view.unmount();
});

describe("ShortcutModeCycle and ShortcutModeSelect hydration", () => {
  async function hydrate(stored: HintMode) {
    const spy = spyHintStorage({ initial: stored });
    const registry = createShortcutRegistry({
      platform: "other",
      warnings: false,
      hintMode: { storage: spy.storage },
    });
    const view = await hydrateWithErrors(
      <ShortcutProvider registry={registry}>
        <ShortcutModeCycle labels={{ bar: "Bar", inline: "Inline", disabled: "Off" }} />
        <ShortcutModeSelect aria-label="Hint mode" labels={{ bar: "Bar", inline: "Inline" }} />
      </ShortcutProvider>,
    );
    open.push(view);
    return { view, registry };
  }

  const cycleOf = (view: HydrationResult) =>
    view.container.querySelector('[data-slot="mode-cycle"]');
  const selectOf = (view: HydrationResult) =>
    view.container.querySelector<HTMLSelectElement>('[data-slot="mode-select"]');

  test("the server renders the default mode and a stored mode shows after hydration, with no mismatch", async () => {
    const { view, registry } = await hydrate("inline");
    expect(view.html.match(/data-active-mode="bar"/g)).toHaveLength(2);
    expect(view.errors).toEqual([]);
    expect(cycleOf(view)?.getAttribute("data-active-mode")).toBe("inline");
    expect(cycleOf(view)?.querySelector("svg")?.getAttribute("data-icon")).toBe("inline");
    expect(cycleOf(view)?.textContent).toBe("Inline");
    expect(selectOf(view)?.getAttribute("data-active-mode")).toBe("inline");
    expect(selectOf(view)?.value).toBe("inline");
    registry.dispose();
  });

  test("a stored disabled mode hydrates with no error and both controls stay rendered", async () => {
    const { view, registry } = await hydrate("disabled");
    expect(view.errors).toEqual([]);
    expect(cycleOf(view)?.getAttribute("data-active-mode")).toBe("disabled");
    expect(selectOf(view)?.value).toBe("disabled");
    registry.dispose();
  });

  test("the default stored mode hydrates with no error and no change", async () => {
    const { view, registry } = await hydrate("bar");
    expect(view.errors).toEqual([]);
    expect(cycleOf(view)?.getAttribute("data-active-mode")).toBe("bar");
    registry.dispose();
  });
});
