/** What `useKeyParts` returns for one key string. */
export interface KeyParts {
  /** Display tokens in platform order, for example `["Ctrl", "K"]` or `["⌘", "K"]`. */
  readonly parts: readonly string[];
  /** Text between the parts: `null` on Mac (no separator), `"+"` elsewhere. */
  readonly separator: string | null;
  /** Value for `aria-keyshortcuts`, for example `Control+K` or `Meta+K`. */
  readonly ariaShortcuts: string;
  /** The parts joined with ` + `, for example `Ctrl + K`. Used as the accessible name of the badge. */
  readonly combinationLabel: string;
}
