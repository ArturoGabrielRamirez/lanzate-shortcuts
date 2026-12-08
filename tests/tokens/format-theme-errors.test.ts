import { describe, expect, test } from "bun:test";
import type { TransformedToken } from "style-dictionary/types";
import { formatTheme } from "../../scripts/format-theme";

function make(value: unknown, extension?: unknown): TransformedToken {
  return {
    path: ["color", "demo"],
    $value: value,
    ...(extension === undefined ? {} : { $extensions: { "lanzate-shortcuts": extension } }),
  } as unknown as TransformedToken;
}

describe("formatTheme fails loudly", () => {
  test("a light value with an unresolved reference names the token", () => {
    expect(() => formatTheme([make("{color.other}")])).toThrow(
      /--ls-color-demo.*unresolved reference/,
    );
  });

  test("a dark value with an unresolved reference names the token", () => {
    expect(() => formatTheme([make("red", { dark: "{color.other}" })])).toThrow(
      /--ls-color-demo.*dark value.*unresolved reference/,
    );
  });

  test("a dark value that is not a string names the token", () => {
    expect(() => formatTheme([make("red", { dark: 5 })])).toThrow(
      /--ls-color-demo.*must be a string/,
    );
  });

  test("an unknown extension key names the token and the key", () => {
    expect(() => formatTheme([make("red", { dark: "blue", darkest: "black" })])).toThrow(
      /--ls-color-demo.*"darkest"/,
    );
  });

  test("an extension that is not an object names the token", () => {
    expect(() => formatTheme([make("red", "blue")])).toThrow(/--ls-color-demo.*must be an object/);
  });

  test("valid tokens still format", () => {
    expect(formatTheme([make("red", { dark: "blue" })])).toContain("--ls-color-demo: blue;");
  });
});
