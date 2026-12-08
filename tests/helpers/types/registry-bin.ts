import type { RenderResult } from "@testing-library/react";
import type { ReactNode } from "react";
import type { HintMode, Platform, ShortcutRegistry } from "../../../src/core";

export interface RegistryBin {
  /** A registry for `platform`, started in `mode` (default `"bar"`, set explicitly because the store persists). It is disposed by `disposeAll`. */
  make: (platform: Platform, mode?: HintMode) => ShortcutRegistry;
  /** Renders `ui` inside a provider with a new registry for `platform`. */
  on: (platform: Platform, ui: ReactNode, mode?: HintMode) => RenderResult;
  /** Disposes every registry made so far. */
  disposeAll: () => void;
}
