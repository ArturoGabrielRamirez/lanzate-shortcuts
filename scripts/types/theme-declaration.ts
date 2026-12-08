/** One custom property of the theme: its light value and, when it changes, its dark value. */
export interface ThemeDeclaration {
  /** Full custom property name, for example `--ls-key-bg`. */
  readonly name: string;
  readonly light: string;
  readonly dark: string | null;
}
