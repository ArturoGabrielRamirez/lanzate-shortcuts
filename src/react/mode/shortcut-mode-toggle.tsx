import { forwardRef } from "react";
import { joinClassNames } from "../shared/join-class-names";
import { DEFAULT_TOGGLE_SIZE } from "./constants/mode-control-defaults";
import type { ShortcutModeToggleProps } from "./types/shortcut-mode-toggle-props";
import { useModeControl } from "./use-mode-control";

/**
 * A segmented control with one native button per mode. It always renders, `disabled` included, because it is the
 * control that brings the hints back. Uncontrolled (no `value`) a click writes the stored hint mode; controlled, `value`
 * wins and the store is not touched. `onChange` is called in both cases. The library has no built-in text: `labels`
 * gives the text per mode and a missing entry falls back to the mode id. Name the group with `aria-label` or
 * `aria-labelledby`. An empty `modes` renders nothing.
 */
export const ShortcutModeToggle = forwardRef<HTMLDivElement, ShortcutModeToggleProps>(
  function ShortcutModeToggle(
    { value, onChange, modes, labels, size = DEFAULT_TOGGLE_SIZE, className, ...rest },
    ref,
  ) {
    const control = useModeControl({ value, onChange, modes });
    if (control.modes.length === 0) return null;
    return (
      <div
        {...rest}
        ref={ref}
        role="group"
        data-slot="mode-toggle"
        data-active-mode={control.mode}
        data-size={size}
        className={joinClassNames("ls-toggle", size === "sm" && "ls-toggle--sm", className)}
      >
        {control.modes.map((option) => {
          const active = option === control.mode;
          return (
            <button
              key={option}
              type="button"
              data-slot="mode-toggle-option"
              data-option={option}
              data-active={active ? "true" : undefined}
              aria-pressed={active}
              className="ls-toggle__option"
              onClick={() => control.select(option)}
            >
              {labels?.[option] ?? option}
            </button>
          );
        })}
      </div>
    );
  },
);
