import type { TransformedToken } from "style-dictionary/types";
import {
  AUTO_SELECTOR,
  DARK_SELECTORS,
  EXTENSION_KEY,
  LIGHT_SELECTOR,
  KNOWN_EXTENSION_KEYS,
  REFERENCE_PATTERN,
  ROOT_SELECTOR,
  THEME_HEADER,
  VARIABLE_PREFIX,
} from "./constants/theme-format";
import type { Scheme } from "./types/scheme";
import type { ThemeDeclaration } from "./types/theme-declaration";

function tokenName(token: TransformedToken): string {
  return `${VARIABLE_PREFIX}${token.path.join("-")}`;
}

function assertLiteral(token: TransformedToken, value: string, where: string): void {
  if (REFERENCE_PATTERN.test(value)) {
    throw new Error(`Token ${tokenName(token)}: ${where} has an unresolved reference "${value}"`);
  }
}

function readDark(token: TransformedToken): string | null {
  const extension: unknown = token.$extensions?.[EXTENSION_KEY];
  if (extension === undefined) return null;
  if (typeof extension !== "object" || extension === null || Array.isArray(extension)) {
    throw new Error(`Token ${tokenName(token)}: "${EXTENSION_KEY}" extension must be an object`);
  }
  for (const key of Object.keys(extension)) {
    if (!KNOWN_EXTENSION_KEYS.includes(key)) {
      throw new Error(
        `Token ${tokenName(token)}: unknown "${EXTENSION_KEY}" extension key "${key}"`,
      );
    }
  }
  if (!("dark" in extension)) return null;
  const dark = extension.dark;
  if (typeof dark !== "string") {
    throw new Error(`Token ${tokenName(token)}: the dark value must be a string`);
  }
  assertLiteral(token, dark, "the dark value");
  return dark;
}

/** Turns a token into a declaration. The name is explicit (`--ls-` plus the path), never derived from a transform. */
function toDeclaration(token: TransformedToken): ThemeDeclaration {
  const light = String(token.$value);
  assertLiteral(token, light, "the value");
  return { name: tokenName(token), light, dark: readDark(token) };
}

function print(
  declarations: readonly ThemeDeclaration[],
  scheme: Scheme,
  indent: string,
): string[] {
  const lines = [`${indent}color-scheme: ${scheme};`];
  for (const declaration of declarations) {
    const value = scheme === "dark" ? declaration.dark : declaration.light;
    if (value !== null) lines.push(`${indent}${declaration.name}: ${value};`);
  }
  return lines;
}

function block(selector: string, lines: readonly string[], indent = ""): string[] {
  return [`${indent}${selector} {`, ...lines, `${indent}}`];
}

/**
 * Builds the text of `theme.css` from the tokens. Block order matters (equal specificity, the later block wins):
 * `:root` (light), the auto media query, `.dark`, the dark attribute, the light attribute. There is no bare
 * `prefers-color-scheme` block: the OS is followed only under `[data-ls-color-scheme="auto"]`. The dark list is built
 * once and printed three times, so the three forms cannot drift.
 */
export function formatTheme(tokens: readonly TransformedToken[]): string {
  const all = tokens.map(toDeclaration);
  const themed = all.filter((declaration) => declaration.dark !== null);
  const dark = (indent: string) => print(themed, "dark", indent);
  const out = [
    THEME_HEADER,
    ...block(ROOT_SELECTOR, print(all, "light", "  ")),
    ...block("@media (prefers-color-scheme: dark)", block(AUTO_SELECTOR, dark("    "), "  ")),
    ...DARK_SELECTORS.flatMap((selector) => block(selector, dark("  "))),
    ...block(LIGHT_SELECTOR, print(themed, "light", "  ")),
  ];
  return `${out.join("\n")}\n`;
}
