import type { MatchBy } from "../../keys/types/match-by";
import type { ParsedShortcut } from "../../keys/types/parsed-shortcut";

/** Read-only view of a registered shortcut. Replaced by a new object on every update (stable snapshots). */
export interface ShortcutEntry {
  readonly id: number;
  /** As written by the caller. */
  readonly keys: string;
  /** Canonical form of `keys`. */
  readonly normalized: string;
  readonly parsed: ParsedShortcut;
  readonly scope: string;
  readonly label: string | undefined;
  readonly enabled: boolean;
  readonly matchBy: MatchBy;
  readonly enableInInputs: boolean;
  readonly ignoreWhenFocusWithin: readonly string[];
  readonly preventDefault: boolean;
  readonly allowRepeat: boolean;
  /** Registration order; higher wins inside one scope. */
  readonly order: number;
}
