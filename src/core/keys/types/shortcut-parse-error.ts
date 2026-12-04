/** Error thrown by `parseKeys` (and by `register` for an invalid string). `name` is "ShortcutParseError". */
export type ShortcutParseError = Error & { readonly name: "ShortcutParseError" };
