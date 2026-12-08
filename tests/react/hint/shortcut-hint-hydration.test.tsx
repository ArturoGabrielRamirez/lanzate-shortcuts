import { cleanupDom, setupDom } from "../../dom";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { createShortcutRegistry } from "../../../src/core";
import type { Platform } from "../../../src/core";
import { ShortcutHint, ShortcutProvider } from "../../../src/react";
import { hydrateWithErrors } from "../../helpers/hydrate-with-errors";
import type { HydrationResult } from "../../helpers/types/hydration-result";

beforeAll(setupDom);
afterAll(cleanupDom);

const open: HydrationResult[] = [];
afterEach(async () => {
  for (const view of open.splice(0)) await view.unmount();
});

describe("ShortcutHint hydration", () => {
  async function hydrate(platform: Platform, keys: string) {
    const registry = createShortcutRegistry({ platform, warnings: false });
    const ui = (
      <ShortcutProvider registry={registry}>
        <ShortcutHint keys={keys} />
      </ShortcutProvider>
    );
    const view = await hydrateWithErrors(ui);
    open.push(view);
    return { view, registry };
  }

  test("server markup is Ctrl+K; a Mac client switches to the command sign with no mismatch", async () => {
    const { view, registry } = await hydrate("mac", "mod+k");
    expect(view.html).toContain(">Ctrl<");
    expect(view.errors).toEqual([]);
    const caps = [...view.container.querySelectorAll('[data-slot="key"]')].map(
      (n) => n.textContent,
    );
    expect(caps).toEqual(["⌘", "K"]);
    expect(view.container.querySelector('[data-slot="separator"]')).toBeNull();
    registry.dispose();
  });

  test("a non-Mac client keeps Ctrl+K with no mismatch", async () => {
    const { view, registry } = await hydrate("other", "mod+k");
    expect(view.errors).toEqual([]);
    expect(view.container.querySelector('[data-slot="keys"]')?.textContent).toBe("Ctrl+K");
    registry.dispose();
  });

  test("the first hydration pass keeps the server separator (no extra nodes added or lost)", async () => {
    const { view, registry } = await hydrate("other", "mod+shift+k");
    expect(view.errors).toEqual([]);
    expect(view.container.querySelectorAll('[data-slot="separator"]')).toHaveLength(2);
    registry.dispose();
  });
});
