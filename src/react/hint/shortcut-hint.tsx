import { forwardRef, Fragment } from "react";
import { joinClassNames } from "../shared/join-class-names";
import {
  DEFAULT_HINT_CONTENT,
  DEFAULT_HINT_HIDE_BELOW,
  DEFAULT_HINT_SIZE,
  DEFAULT_HINT_VARIANT,
} from "./constants/hint-defaults";
import type { ShortcutHintProps } from "./types/shortcut-hint-props";
import { useKeyParts } from "./use-key-parts";

/**
 * Key caps for one shortcut, formatted for the platform (`⌘K` on Mac, `Ctrl+K` elsewhere). Always renders, in every
 * hint mode: only what the library places by itself (`WithShortcut`, the bar) obeys the mode.
 * It never sets `aria-hidden` on itself, because its text is real content when used alone.
 */
export const ShortcutHint = forwardRef<HTMLSpanElement, ShortcutHintProps>(function ShortcutHint(
  {
    keys,
    label,
    content = DEFAULT_HINT_CONTENT,
    size = DEFAULT_HINT_SIZE,
    variant = DEFAULT_HINT_VARIANT,
    hideBelow = DEFAULT_HINT_HIDE_BELOW,
    className,
    ...rest
  },
  ref,
) {
  const { parts, separator } = useKeyParts(keys);
  const showLabel = content === "label-and-keys" && label !== undefined && label !== "";

  return (
    <span
      {...rest}
      ref={ref}
      data-slot="hint"
      data-size={size}
      data-variant={variant}
      data-hide-below={hideBelow}
      className={joinClassNames(
        "ls-hint",
        size === "sm" && "ls-hint--sm",
        variant === "outline" && "ls-hint--outline",
        className,
      )}
    >
      {showLabel ? (
        <span data-slot="hint-label" className="ls-hint__label">
          {label}
        </span>
      ) : null}
      <kbd data-slot="keys" className="ls-keys">
        {parts.map((part, index) => (
          <Fragment key={index}>
            {index > 0 && separator !== null ? (
              <span data-slot="separator" className="ls-keys__sep" aria-hidden="true">
                {separator}
              </span>
            ) : null}
            <kbd data-slot="key" className="ls-key">
              {part}
            </kbd>
          </Fragment>
        ))}
      </kbd>
    </span>
  );
});
