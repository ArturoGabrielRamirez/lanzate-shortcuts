import type { MatchBy } from "../../keys/types/match-by";

export interface ShortcutOptions {
  /** Plain text shown in hints. Optional: unlabeled shortcuts are listed with `label: undefined`. */
  label?: string | undefined;
  /** Default: "global". Only fires while this scope is reachable in the stack. */
  scope?: string | undefined;
  /** Default: true. A disabled shortcut is not matched, not listed as active and cannot conflict. */
  enabled?: boolean | undefined;
  /** "key" (default) compares event.key; "code" compares event.code (physical position). */
  matchBy?: MatchBy | undefined;
  /** Default: false. Fire while focus is in a text-like input, textarea, select or contenteditable. */
  enableInInputs?: boolean | undefined;
  /** CSS selector(s). Do not fire when the event target is inside a matching element. */
  ignoreWhenFocusWithin?: string | readonly string[] | undefined;
  /** Default: true. Call event.preventDefault() when the shortcut fires (also on a suppressed repeat). */
  preventDefault?: boolean | undefined;
  /** Default: false. Run the handler again on key repeat (holding the key). */
  allowRepeat?: boolean | undefined;
}
