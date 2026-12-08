/** Joins class names, dropping empty and falsy parts. Used for the `ls-*` classes plus the caller's `className`. */
export function joinClassNames(...parts: readonly (string | false | null | undefined)[]): string {
  return parts.filter((part): part is string => typeof part === "string" && part !== "").join(" ");
}
