/** `<input type>` values that do not take typed text. Any other (or missing) type counts as text-like. */
export const NON_TEXT_INPUT_TYPES: ReadonlySet<string> = new Set([
  "button",
  "checkbox",
  "radio",
  "range",
  "color",
  "file",
  "image",
  "submit",
  "reset",
]);
