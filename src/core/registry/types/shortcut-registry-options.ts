import type { HintModeStoreOptions } from "../../hint-mode/types/hint-mode-store-options";
import type { Platform } from "../../keys/types/platform";
import type { ShortcutEntry } from "./shortcut-entry";
import type { ShortcutWarning } from "./shortcut-warning";

export interface ShortcutRegistryOptions {
  /** Default: `detectPlatform()` on first use. */
  platform?: Platform | undefined;
  /** "auto" (default) = on unless NODE_ENV is "production". true/false force it. */
  warnings?: "auto" | boolean | undefined;
  /** Default: `console.warn("[lanzate-shortcuts] " + message)`. */
  onWarning?: ((warning: ShortcutWarning) => void) | undefined;
  /** Turns the plain `label` into display text (i18n). Default: identity. */
  resolveLabel?: ((label: string, entry: ShortcutEntry) => string) | undefined;
  hintMode?: HintModeStoreOptions | undefined;
}
