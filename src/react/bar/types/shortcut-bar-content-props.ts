import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import type { HintHideBelow } from "../../hint/types/hint-hide-below";
import type { HintSize } from "../../hint/types/hint-size";
import type { ShortcutBarLayout } from "./shortcut-bar-layout";
import type { ShortcutBarPosition } from "./shortcut-bar-position";
import type { ShortcutBarTone } from "./shortcut-bar-tone";

/** Private: what `ShortcutBar` hands to `ShortcutBarContent` once the mode gate has passed (defaults already applied). */
export interface ShortcutBarContentProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  label: ReactNode;
  scopes: readonly string[] | undefined;
  position: ShortcutBarPosition;
  layout: ShortcutBarLayout;
  size: HintSize;
  tone: ShortcutBarTone;
  hideBelow: HintHideBelow;
  barRef: Ref<HTMLDivElement>;
}
