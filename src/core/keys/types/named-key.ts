export interface NamedKey {
  /** Text shown in hints (non-Mac and Mac alike). */
  readonly display: string;
  /** Name used in `aria-keyshortcuts`. */
  readonly aria: string;
  /** Value of `KeyboardEvent.key` (compared lower-cased when matching by key). */
  readonly eventKey: string;
  /** Value of `KeyboardEvent.code`, when the key has a stable physical code. */
  readonly eventCode?: string | undefined;
}
