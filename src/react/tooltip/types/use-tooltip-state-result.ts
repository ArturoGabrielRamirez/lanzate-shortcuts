import type { FocusEvent, PointerEvent } from "react";

/** What `useTooltipState` returns: the open flag and the handlers for the wrapper span. */
export interface UseTooltipStateResult {
  readonly open: boolean;
  readonly handlers: {
    readonly onPointerEnter: (event: PointerEvent<HTMLElement>) => void;
    readonly onPointerLeave: () => void;
    readonly onFocus: (event: FocusEvent<HTMLElement>) => void;
    readonly onBlur: (event: FocusEvent<HTMLElement>) => void;
  };
}
