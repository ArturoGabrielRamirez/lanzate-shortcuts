import type { CssRule } from "./types/css-rule";

/** Reads the matching `}` for the `{` at `open`. Returns the index of the `}`. */
function findClose(css: string, open: number): number {
  let depth = 0;
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    else if (css[index] === "}") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  throw new Error("Unbalanced braces in CSS");
}

function readInto(css: string, atRules: readonly string[], out: CssRule[]): void {
  let cursor = 0;
  while (cursor < css.length) {
    const open = css.indexOf("{", cursor);
    if (open === -1) return;
    const prelude = css.slice(cursor, open).trim();
    const close = findClose(css, open);
    const body = css.slice(open + 1, close);
    if (prelude.startsWith("@")) {
      readInto(body, [...atRules, prelude], out);
    } else {
      const declarations = body
        .split(";")
        .map((line) => line.trim().replace(/\s+/g, " "))
        .filter((line) => line !== "");
      out.push({ selector: prelude, declarations, atRules });
    }
    cursor = close + 1;
  }
}

/** Flat list of style rules of a stylesheet (comments removed, `@media` bodies flattened with their prelude). */
export function readCssRules(css: string): CssRule[] {
  const out: CssRule[] = [];
  readInto(css.replace(/\/\*[\s\S]*?\*\//g, ""), [], out);
  return out;
}

/** Splits a selector list on the commas that are not inside parentheses or brackets. */
export function splitSelectors(list: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < list.length; index += 1) {
    const char = list[index];
    if (char === "(" || char === "[") depth += 1;
    else if (char === ")" || char === "]") depth -= 1;
    else if (char === "," && depth === 0) {
      out.push(list.slice(start, index).trim());
      start = index + 1;
    }
  }
  out.push(list.slice(start).trim());
  return out;
}

/** True when the whole selector is one `:where(...)` whose parenthesis closes at the very end. */
export function isWhereWrapped(selector: string): boolean {
  if (!selector.startsWith(":where(")) return false;
  let depth = 0;
  for (let index = ":where".length; index < selector.length; index += 1) {
    if (selector[index] === "(") depth += 1;
    else if (selector[index] === ")") {
      depth -= 1;
      if (depth === 0) return index === selector.length - 1;
    }
  }
  return false;
}

/** Every `--ls-*` name read by a `var(...)` in the text. */
export function readVarNames(css: string): string[] {
  return [...css.matchAll(/var\(\s*(--ls-[\w-]+)/g)].map((match) => match[1] ?? "");
}
