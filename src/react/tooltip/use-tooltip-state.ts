import { useCallback, useEffect, useRef, useState } from "react";
import type { FocusEvent, PointerEvent } from "react";
import type { UseTooltipStateResult } from "./types/use-tooltip-state-result";

/** `:focus-visible` check; an engine without support counts as "yes", so keyboard focus always opens. */
function isFocusVisible(target: EventTarget): boolean {
  try {
    return (target as Element).matches(":focus-visible");
  } catch {
    return true;
  }
}

/**
 * Open state of a tooltip: `open = (hovered || focused) && !dismissed`. Hover opens after `delay` ms (`0`, negative or
 * non-finite: at once), focus-visible opens at once, leave and blur close at once, Escape dismisses until the next
 * hover or focus. Touch pointers are ignored. The `document` keydown listener exists only while open, and the timer
 * and listener are gone on unmount. Private: not exported from the barrel.
 */
export function useTooltipState(delay: number): UseTooltipStateResult {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const open = (hovered || focused) && !dismissed;

  const clearTimer = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setDismissed(true);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const onPointerEnter = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "touch") return;
      clearTimer();
      setDismissed(false);
      const wait = Number.isFinite(delay) && delay > 0 ? delay : 0;
      if (wait === 0) {
        setHovered(true);
        return;
      }
      timer.current = setTimeout(() => {
        timer.current = null;
        setHovered(true);
      }, wait);
    },
    [clearTimer, delay],
  );

  const onPointerLeave = useCallback(() => {
    clearTimer();
    setHovered(false);
  }, [clearTimer]);

  const onFocus = useCallback((event: FocusEvent<HTMLElement>) => {
    if (!isFocusVisible(event.target)) return;
    setDismissed(false);
    setFocused(true);
  }, []);

  const onBlur = useCallback((event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    setFocused(false);
  }, []);

  return { open, handlers: { onPointerEnter, onPointerLeave, onFocus, onBlur } };
}
