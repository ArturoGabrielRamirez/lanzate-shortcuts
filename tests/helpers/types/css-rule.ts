export interface CssRule {
  /** The selector list as written, trimmed (may hold several selectors separated by commas). */
  readonly selector: string;
  /** Declarations as `property: value` text, in file order, without the trailing semicolon. */
  readonly declarations: readonly string[];
  /** Preludes of the at-rules around the rule, outermost first (for example `@media (hover: none)`). */
  readonly atRules: readonly string[];
}
