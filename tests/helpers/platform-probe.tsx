import { usePlatform } from "../../src/react";
import type { Platform } from "../../src/core";

/** Calls `usePlatform`, hands every value to `onValue` and renders the shortcut label for it (`⌘` or `Ctrl`). */
export function PlatformProbe({
  onValue,
}: {
  onValue?: (value: Platform) => void;
}): React.JSX.Element {
  const platform = usePlatform();
  onValue?.(platform);
  return <output>{platform === "mac" ? "⌘K" : "Ctrl+K"}</output>;
}
