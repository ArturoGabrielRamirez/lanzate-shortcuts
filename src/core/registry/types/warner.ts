import type { ShortcutWarning } from "./shortcut-warning";

export interface Warner {
  /** Reports a warning at most once per `key`. A throwing `onWarning` is swallowed. */
  warnOnce(key: string, warning: ShortcutWarning): void;
}
