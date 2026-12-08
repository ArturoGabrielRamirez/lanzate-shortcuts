import { forwardRef } from "react";
import { useHintMode } from "../use-hint-mode";
import {
  DEFAULT_BAR_HIDE_BELOW,
  DEFAULT_BAR_LAYOUT,
  DEFAULT_BAR_POSITION,
  DEFAULT_BAR_SIZE,
  DEFAULT_BAR_TONE,
} from "./constants/bar-defaults";
import { ShortcutBarContent } from "./shortcut-bar-content";
import type { ShortcutBarProps } from "./types/shortcut-bar-props";

/**
 * A contextual bar listing the active shortcuts that have a label, in `bar` mode. In `inline` and `disabled` mode it
 * renders nothing and holds no registry subscription (only the hint-mode one); with no entry to show it renders
 * nothing either. Entry text comes from `registry.getLabel` (the entry `label` or `resolveLabel`), the heading from the
 * `label` prop; the library has no built-in text.
 *
 * `position` is plain zero-specificity CSS keyed by `data-position`: override it with your own class or the
 * `--ls-bar-*` variables, or use `"static"` (no positioning) and place it yourself. A fixed bar is not portaled, so an
 * ancestor with `transform` or `filter` changes where it anchors.
 */
export const ShortcutBar = forwardRef<HTMLDivElement, ShortcutBarProps>(function ShortcutBar(
  {
    label,
    scopes,
    position = DEFAULT_BAR_POSITION,
    layout = DEFAULT_BAR_LAYOUT,
    size = DEFAULT_BAR_SIZE,
    tone = DEFAULT_BAR_TONE,
    hideBelow = DEFAULT_BAR_HIDE_BELOW,
    ...rest
  },
  ref,
) {
  const [mode] = useHintMode();
  if (mode !== "bar") return null;
  return (
    <ShortcutBarContent
      {...rest}
      barRef={ref}
      label={label}
      scopes={scopes}
      position={position}
      layout={layout}
      size={size}
      tone={tone}
      hideBelow={hideBelow}
    />
  );
});
