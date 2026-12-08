import type { CssKeyframeStep, CssRule } from "./types/css-rule";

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

function readInto(
  css: string,
  atRules: readonly string[],
  out: CssRule[],
  frames: CssKeyframeStep[],
): void {
  let cursor = 0;
  while (cursor < css.length) {
    const open = css.indexOf("{", cursor);
    if (open === -1) return;
    const prelude = css.slice(cursor, open).trim();
    const close = findClose(css, open);
    const body = css.slice(open + 1, close);
    if (/^@(-\w+-)?keyframes(?![\w-])/.test(prelude)) {
      // Steps (`from`, `to`, `45%`) are not selectors: they go to their own list.
      const inner: CssRule[] = [];
      readInto(body, [], inner, []);
      for (const step of inner) {
        frames.push({
          name: prelude.replace(/^@(-\w+-)?keyframes\s+/, ""),
          step: step.selector,
          declarations: step.declarations,
          atRules,
        });
      }
    } else if (prelude.startsWith("@")) {
      readInto(body, [...atRules, prelude], out, frames);
    } else {
      out.push({ selector: prelude, declarations: readDeclarations(body), atRules });
    }
    cursor = close + 1;
  }
}

function readDeclarations(body: string): string[] {
  return body
    .split(";")
    .map((line) => line.trim().replace(/\s+/g, " "))
    .filter((line) => line !== "");
}

/** Flat list of style rules of a stylesheet (comments removed, `@media` bodies flattened, `@keyframes` steps left out). */
export function readCssRules(css: string): CssRule[] {
  const out: CssRule[] = [];
  readInto(css.replace(/\/\*[\s\S]*?\*\//g, ""), [], out, []);
  return out;
}

/** Flat list of the steps of every `@keyframes` block, with the at-rules that wrap the `@keyframes`. */
export function readKeyframes(css: string): CssKeyframeStep[] {
  const frames: CssKeyframeStep[] = [];
  readInto(css.replace(/\/\*[\s\S]*?\*\//g, ""), [], [], frames);
  return frames;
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

/**
 * True when the whole selector is one `:where(...)` whose parenthesis closes at the very end, optionally followed by one
 * pseudo-element (`:where(.a)::after`). A pseudo-element inside `:where()` is invalid and drops the rule.
 */
export function isWhereWrapped(selector: string): boolean {
  if (!selector.startsWith(":where(")) return false;
  let depth = 0;
  for (let index = ":where".length; index < selector.length; index += 1) {
    if (selector[index] === "(") depth += 1;
    else if (selector[index] === ")") {
      depth -= 1;
      if (depth === 0) return /^(::[a-z-]+)?$/.test(selector.slice(index + 1));
    }
  }
  return false;
}

/** Every `--ls-*` name read by a `var(...)` in the text. */
export function readVarNames(css: string): string[] {
  return [...css.matchAll(/var\(\s*(--ls-[\w-]+)/g)].map((match) => match[1] ?? "");
}
