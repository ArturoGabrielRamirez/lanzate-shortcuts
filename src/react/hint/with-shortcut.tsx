import { useId } from "react";
import type { ReactElement } from "react";
import { useHintMode } from "../use-hint-mode";
import { joinClassNames } from "../shared/join-class-names";
import { addShortcutAria } from "./add-shortcut-aria";
import {
  DEFAULT_HINT_CONTENT,
  DEFAULT_HINT_SIZE,
  DEFAULT_HINT_VARIANT,
} from "./constants/hint-defaults";
import {
  DEFAULT_WITH_SHORTCUT_APPEARANCE,
  DEFAULT_WITH_SHORTCUT_HIDE_BELOW,
  DEFAULT_WITH_SHORTCUT_PLACEMENT,
} from "./constants/with-shortcut-defaults";
import { ShortcutBadge } from "./shortcut-badge";
import { ShortcutHint } from "./shortcut-hint";
import type { WithShortcutProps } from "./types/with-shortcut-props";
import { useKeyParts } from "./use-key-parts";

/**
 * Shows the shortcut of an element next to it, only in `inline` mode. It describes a shortcut; it does not register one.
 *
 * `placement="end"` (default) returns a fragment: the child first, then the hint as a following sibling in flow. In
 * `bar` and `disabled` mode (and with `visible={false}`) the output is exactly the child: no wrapper, no attribute.
 * A block-level child (a full-width button) pushes the hint to the next line; wrap both in your own flex row to keep
 * them side by side.
 *
 * A corner placement wraps the child and a badge in one positioned span. That span is present in every mode (it is
 * inert in `bar` and `disabled`), so the child keeps its DOM node, state and focus when the mode changes. Keep
 * `placement` static per call site: switching between `end` and a corner remounts the child once. An ancestor with
 * `overflow: hidden` clips an overhanging badge (no collision handling).
 *
 * While the hint is shown, a single React element child gets `aria-keyshortcuts` and `aria-describedby`. A custom
 * component must forward those props to its root to receive them; otherwise only the visible hint remains.
 */
export function WithShortcut({
  keys,
  label,
  children,
  placement = DEFAULT_WITH_SHORTCUT_PLACEMENT,
  wrapperClassName,
  appearance = DEFAULT_WITH_SHORTCUT_APPEARANCE,
  content = DEFAULT_HINT_CONTENT,
  size = DEFAULT_HINT_SIZE,
  variant = DEFAULT_HINT_VARIANT,
  visible = true,
  ariaKeyShortcuts = true,
  hideBelow = DEFAULT_WITH_SHORTCUT_HIDE_BELOW,
}: WithShortcutProps): ReactElement {
  const [mode] = useHintMode();
  const { ariaShortcuts } = useKeyParts(keys);
  const hintId = useId();
  const showHint = visible !== false && mode === "inline";
  const child =
    showHint && ariaKeyShortcuts !== false
      ? addShortcutAria(children, ariaShortcuts, hintId)
      : children;

  const badge = (
    <ShortcutBadge
      id={hintId}
      keys={keys}
      size={size}
      variant={variant}
      hideBelow={hideBelow}
      data-placement={placement}
      className="ls-with-shortcut__hint"
    />
  );

  if (placement !== "end") {
    return (
      <span
        data-slot="with-shortcut"
        data-placement={placement}
        className={joinClassNames("ls-with-shortcut", wrapperClassName)}
      >
        {child}
        {showHint ? badge : null}
      </span>
    );
  }

  return (
    <>
      {child}
      {showHint ? (
        appearance === "badge" ? (
          badge
        ) : (
          <ShortcutHint
            id={hintId}
            keys={keys}
            label={label}
            content={content}
            size={size}
            variant={variant}
            hideBelow={hideBelow}
            data-placement={placement}
            className="ls-with-shortcut__hint"
          />
        )
      ) : null}
    </>
  );
}
