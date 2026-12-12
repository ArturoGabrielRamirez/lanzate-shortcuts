import { ICON_SHAPES } from "./constants/icon-shapes";
import { ICON_VIEW_BOX } from "./constants/icon-view-box";
import type { ModeIconProps } from "./types/mode-icon-props";

/**
 * Private: the default icon of a mode (keyboard, eye, struck-through keyboard). Decorative, so it is hidden from
 * assistive technology. Size and stroke come from CSS variables, color from `currentColor`.
 */
export function ModeIcon({ mode }: ModeIconProps) {
  return (
    <svg
      className="ls-mode-icon"
      data-icon={mode}
      viewBox={ICON_VIEW_BOX}
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {ICON_SHAPES[mode].paths.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}
