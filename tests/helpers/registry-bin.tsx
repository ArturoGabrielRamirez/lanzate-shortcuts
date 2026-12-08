import { render } from "@testing-library/react";
import { createShortcutRegistry } from "../../src/core";
import type { ShortcutRegistry } from "../../src/core";
import { ShortcutProvider } from "../../src/react";
import type { RegistryBin } from "./types/registry-bin";

/** Makes registries and renders inside providers, and remembers the registries so a test file can dispose them. */
export function createRegistryBin(): RegistryBin {
  const created: ShortcutRegistry[] = [];
  const make: RegistryBin["make"] = (platform, mode) => {
    const registry = createShortcutRegistry({ platform, warnings: false });
    created.push(registry);
    // The default store persists in localStorage, so a test must always set the mode it expects.
    registry.hintMode.setMode(mode ?? "bar");
    return registry;
  };
  return {
    make,
    on: (platform, ui, mode) =>
      render(<ShortcutProvider registry={make(platform, mode)}>{ui}</ShortcutProvider>),
    disposeAll: () => {
      for (const registry of created.splice(0)) registry.dispose();
    },
  };
}
