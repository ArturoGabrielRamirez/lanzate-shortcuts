import { forwardRef } from "react";
import { isHintMode } from "../../core/hint-mode/is-hint-mode";
import { joinClassNames } from "../shared/join-class-names";
import type { ShortcutModeSelectProps } from "./types/shortcut-mode-select-props";
import { useModeControl } from "./use-mode-control";

/**
 * A native `<select>` with one option per mode. It always renders, `disabled` included. Uncontrolled a change writes
 * the stored hint mode; controlled, `value` wins and the store is not touched. `onChange` receives the mode, not the
 * event, in both cases. Option text comes from `labels` (plain strings) and falls back to the mode id. Name it with
 * `aria-label`, `aria-labelledby` or an associated `<label>`. An empty `modes` renders nothing.
 */
export const ShortcutModeSelect = forwardRef<HTMLSelectElement, ShortcutModeSelectProps>(
  function ShortcutModeSelect({ value, onChange, modes, labels, className, ...rest }, ref) {
    const control = useModeControl({ value, onChange, modes });
    if (control.modes.length === 0) return null;
    return (
      <select
        {...rest}
        ref={ref}
        data-slot="mode-select"
        data-active-mode={control.mode}
        className={joinClassNames("ls-select", className)}
        value={control.mode}
        onChange={(event) => {
          const chosen = event.target.value;
          if (isHintMode(chosen)) control.select(chosen);
        }}
      >
        {control.modes.map((option) => (
          <option key={option} value={option}>
            {labels?.[option] ?? option}
          </option>
        ))}
      </select>
    );
  },
);
