import { forwardRef } from "react";
import { joinClassNames } from "../shared/join-class-names";
import {
  DEFAULT_HINT_HIDE_BELOW,
  DEFAULT_HINT_SIZE,
  DEFAULT_HINT_VARIANT,
} from "./constants/hint-defaults";
import type { ShortcutBadgeProps } from "./types/shortcut-badge-props";
import { useKeyParts } from "./use-key-parts";

/**
 * Compact square with only the main key (`K` for `mod+k`). Modifiers are left out on purpose; the root is a
 * `role="img"` named with the full combination (`Ctrl + K`, `⌘ + K` on Mac) so assistive tech does not read only "K".
 * A caller `aria-label` or `aria-labelledby` wins over the default name. The default hover `title` is set only when
 * the caller gave no `title`, no `aria-label` and no `aria-labelledby`, so a caller name is never contradicted by the
 * hover text. Always renders, in every hint mode.
 */
export const ShortcutBadge = forwardRef<HTMLSpanElement, ShortcutBadgeProps>(function ShortcutBadge(
  {
    keys,
    size = DEFAULT_HINT_SIZE,
    variant = DEFAULT_HINT_VARIANT,
    hideBelow = DEFAULT_HINT_HIDE_BELOW,
    className,
    title,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    ...rest
  },
  ref,
) {
  const { parts, combinationLabel } = useKeyParts(keys);
  const mainKey = parts[parts.length - 1];

  return (
    <span
      {...rest}
      ref={ref}
      role="img"
      aria-label={ariaLabel ?? (ariaLabelledBy === undefined ? combinationLabel : undefined)}
      aria-labelledby={ariaLabelledBy}
      title={
        title ??
        (ariaLabel === undefined && ariaLabelledBy === undefined ? combinationLabel : undefined)
      }
      data-slot="badge"
      data-size={size}
      data-variant={variant}
      data-hide-below={hideBelow}
      className={joinClassNames(
        "ls-badge",
        size === "sm" && "ls-badge--sm",
        variant === "outline" && "ls-badge--outline",
        className,
      )}
    >
      <kbd data-slot="key" className="ls-key">
        {mainKey}
      </kbd>
    </span>
  );
});
