import type { ComponentPropsWithoutRef, ReactNode } from "react";
import type { HintMode } from "../../../core/hint-mode/types/hint-mode";
import type { HintSize } from "../../hint/types/hint-size";

export interface ShortcutModeToggleProps extends Omit<
  ComponentPropsWithoutRef<"div">,
  "children" | "onChange"
> {
  /** Controlled mode. Default: the registry's hint mode (`useHintMode`). */
  value?: HintMode | undefined;
  /** Called with the chosen mode in controlled and uncontrolled use. */
  onChange?: ((mode: HintMode) => void) | undefined;
  /** Which modes to offer, in order. Default: `HINT_MODES`. An empty list renders nothing. */
  modes?: readonly HintMode[] | undefined;
  /** Text per mode. The library has no built-in prose: a missing entry falls back to the mode id ("bar", "inline", "disabled"). */
  labels?: Partial<Record<HintMode, ReactNode>> | undefined;
  /** Default `"md"`. */
  size?: HintSize | undefined;
}
