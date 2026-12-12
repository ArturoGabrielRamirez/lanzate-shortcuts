import type { ComponentPropsWithoutRef, ReactNode } from "react";
import type { HintMode } from "../../../core/hint-mode/types/hint-mode";
import type { HintSize } from "../../hint/types/hint-size";
import type { ShortcutModeIcons } from "./shortcut-mode-icons";

export interface ShortcutModeCycleProps extends Omit<
  ComponentPropsWithoutRef<"button">,
  "children" | "value" | "onChange" | "type"
> {
  /** Controlled mode. Default: the registry's hint mode (`useHintMode`). */
  value?: HintMode | undefined;
  /** Called with the next mode on each click, in controlled and uncontrolled use. */
  onChange?: ((mode: HintMode) => void) | undefined;
  /** Modes to cycle through, in order. Default: `HINT_MODES` (bar, inline, disabled, then bar again). An empty list renders nothing. */
  modes?: readonly HintMode[] | undefined;
  /** Accessible name per mode (what the button says it is now). A missing entry falls back to the mode id. A caller `aria-label` wins. */
  labels?: Partial<Record<HintMode, ReactNode>> | undefined;
  /** Replaces the drawn icon of the listed modes. The icon wrapper is always `aria-hidden`. */
  icons?: ShortcutModeIcons | undefined;
  /** Default `"md"`. */
  size?: HintSize | undefined;
}
