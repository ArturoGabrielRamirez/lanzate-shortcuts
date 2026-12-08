import { useMemo } from "react";
import { getAriaKeyShortcuts, getKeyParts } from "../../core/keys/format-keys";
import { usePlatform } from "../use-platform";
import type { KeyParts } from "./types/key-parts";

/**
 * Display data for one key string, formatted for the current platform. The platform is `"other"` on the server and in
 * the hydration render (so `Ctrl+K` is the server markup), then the real one (`⌘K` on Mac).
 * An invalid string throws a `ShortcutParseError` during render, like `useShortcut`. Takes a string only.
 */
export function useKeyParts(keys: string): KeyParts {
  const platform = usePlatform();
  return useMemo<KeyParts>(() => {
    const parts = getKeyParts(keys, { platform });
    return {
      parts,
      separator: platform === "mac" ? null : "+",
      ariaShortcuts: getAriaKeyShortcuts(keys, { platform }),
      combinationLabel: parts.join(" + "),
    };
  }, [keys, platform]);
}
