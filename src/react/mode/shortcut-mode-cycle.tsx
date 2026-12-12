import { forwardRef } from "react";
import { joinClassNames } from "../shared/join-class-names";
import { DEFAULT_CYCLE_SIZE } from "./constants/default-cycle-size";
import { ModeIcon } from "./icons/mode-icon";
import type { ShortcutModeCycleProps } from "./types/shortcut-mode-cycle-props";
import { useModeControl } from "./use-mode-control";

/**
 * One button that shows the icon of the current mode and moves to the next mode on click (default order: bar, inline,
 * disabled, then bar again). It always renders, `disabled` included. Uncontrolled a click writes the stored hint
 * mode; controlled, `value` wins and the store is not touched. `onChange` is called in both cases. The accessible name
 * is the visually hidden live label (`labels[mode]`, falling back to the mode id); a caller `aria-label` wins. An empty
 * `modes` renders nothing.
 */
export const ShortcutModeCycle = forwardRef<HTMLButtonElement, ShortcutModeCycleProps>(
  function ShortcutModeCycle(
    {
      value,
      onChange,
      modes,
      labels,
      icons,
      size = DEFAULT_CYCLE_SIZE,
      className,
      onClick,
      ...rest
    },
    ref,
  ) {
    const control = useModeControl({ value, onChange, modes });
    if (control.modes.length === 0) return null;
    return (
      <button
        {...rest}
        ref={ref}
        type="button"
        data-slot="mode-cycle"
        data-active-mode={control.mode}
        data-size={size}
        className={joinClassNames("ls-cycle", size === "sm" && "ls-cycle--sm", className)}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) control.next();
        }}
      >
        <span data-slot="mode-cycle-icon" className="ls-cycle__icon" aria-hidden="true">
          {icons?.[control.mode] ?? <ModeIcon mode={control.mode} />}
        </span>
        <span
          data-slot="mode-cycle-label"
          className="ls-cycle__label ls-visually-hidden"
          aria-live="polite"
          aria-atomic="true"
        >
          {labels?.[control.mode] ?? control.mode}
        </span>
      </button>
    );
  },
);
