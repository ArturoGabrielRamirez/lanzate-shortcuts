import { useId } from "react";
import type { ReactElement } from "react";
import { ShortcutHint } from "../hint/shortcut-hint";
import { useShortcutRegistry } from "../registry-context";
import { joinClassNames } from "../shared/join-class-names";
import { useShortcuts } from "../use-shortcuts";
import { selectBarEntries } from "./select-bar-entries";
import type { ShortcutBarContentProps } from "./types/shortcut-bar-content-props";

/**
 * The part of the bar that subscribes to the registry and renders the root. Private: `ShortcutBar` only mounts it in
 * `bar` mode, so in the other modes no registry subscription exists. With no entry to show it returns `null` (no empty
 * pill). The server snapshot is empty, so the server and the hydration render both return `null`.
 */
export function ShortcutBarContent({
  label,
  scopes,
  position,
  layout,
  size,
  tone,
  hideBelow,
  barRef,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...rest
}: ShortcutBarContentProps): ReactElement | null {
  const labelId = useId();
  const registry = useShortcutRegistry();
  const entries = useShortcuts();
  const rows = selectBarEntries(entries, { scopes, getLabel: (entry) => registry.getLabel(entry) });
  if (rows.length === 0) return null;

  const hasLabel = label !== undefined && label !== null && label !== false && label !== "";
  const labelledBy = ariaLabelledBy ?? (ariaLabel === undefined && hasLabel ? labelId : undefined);

  return (
    <div
      {...rest}
      ref={barRef}
      role="group"
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      data-slot="bar"
      data-position={position}
      data-layout={layout}
      data-size={size}
      data-tone={tone}
      data-hide-below={hideBelow}
      className={joinClassNames(
        "ls-bar",
        `ls-bar--${position}`,
        layout === "stacked" && "ls-bar--stacked",
        size === "sm" && "ls-bar--sm",
        className,
      )}
    >
      {hasLabel ? (
        <span data-slot="bar-label" id={labelId} className="ls-bar__label">
          {label}
        </span>
      ) : null}
      <ul data-slot="bar-list" className="ls-bar__list">
        {rows.map(({ entry, label: entryLabel }) => (
          <li key={entry.id} data-slot="bar-item" className="ls-bar__item">
            <span data-slot="bar-entry-label" className="ls-bar__entry-label">
              {entryLabel}
            </span>
            <ShortcutHint
              keys={entry.keys}
              content="keys"
              size={size}
              hideBelow="never"
              className="ls-bar__hint"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
