/**
 * Stable string for an `ignoreWhenFocusWithin` value, so an inline array literal compared on every render does not
 * count as a change. Two values with the same selectors in the same order give the same key.
 */
export function getIgnoreSelectorsKey(value: string | readonly string[] | undefined): string {
  if (value === undefined) return "";
  return JSON.stringify(typeof value === "string" ? [value] : value);
}
