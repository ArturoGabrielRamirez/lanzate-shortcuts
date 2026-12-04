/**
 * Symbols with a stable physical position on a US keyboard. Used ONLY for `matchBy: "code"`;
 * matching by key never reads `event.code`.
 */
export const SYMBOL_CODES: Readonly<Record<string, string>> = {
  "/": "Slash",
  ".": "Period",
  ";": "Semicolon",
  "'": "Quote",
  "[": "BracketLeft",
  "]": "BracketRight",
  "\\": "Backslash",
  "-": "Minus",
  "=": "Equal",
  "`": "Backquote",
};
