import type { Platform } from "../../keys/types/platform";
import type { RegisteredShortcut } from "./registered-shortcut";

/** Everything `dispatchEvent` needs. `records` is a copy: handlers may change the live registry while it runs. */
export interface DispatchContext {
  readonly scopes: readonly string[];
  readonly records: readonly RegisteredShortcut[];
  readonly platform: Platform;
  readonly onInvalidSelector: (selector: string) => void;
}
