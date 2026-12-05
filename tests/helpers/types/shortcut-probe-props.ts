import type { ShortcutHandler, ShortcutOptions } from "../../../src/core";

export interface ShortcutProbeProps {
  keys: string;
  onPress?: ShortcutHandler | undefined;
  options?: ShortcutOptions | undefined;
}
