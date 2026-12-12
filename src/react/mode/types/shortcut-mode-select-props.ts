import type { ComponentPropsWithoutRef } from "react";
import type { HintMode } from "../../../core/hint-mode/types/hint-mode";

export interface ShortcutModeSelectProps extends Omit<
  ComponentPropsWithoutRef<"select">,
  "children" | "value" | "defaultValue" | "onChange" | "size"
> {
  /** Controlled mode. Default: the registry's hint mode (`useHintMode`). */
  value?: HintMode | undefined;
  /** Called with the chosen mode (not the event) in controlled and uncontrolled use. */
  onChange?: ((mode: HintMode) => void) | undefined;
  /** Which modes to offer, in order. Default: `HINT_MODES`. An empty list renders nothing. */
  modes?: readonly HintMode[] | undefined;
  /** Option text per mode. Plain text, because an `<option>` cannot hold elements. A missing entry falls back to the mode id. */
  labels?: Partial<Record<HintMode, string>> | undefined;
}
