import { describe, expect, test } from "bun:test";
import { buildTheme } from "../../scripts/build-tokens";
import { readThemeTokens } from "../helpers/theme-tokens";

const LENGTHS: Readonly<Record<string, string>> = {
  "label-gap": "0.75rem",
  "separator-gap": "0.625rem",
  "entry-font-size": "0.75rem",
  "stack-item-gap": "1.1875rem",
  "stack-label-font-size": "0.5625rem",
  "stack-label-max-inline-size": "5rem",
  "key-height": "1rem",
  "key-padding-x": "0.25rem",
  "stack-gap": "0.125rem",
  offset: "1rem",
  radius: "9999px",
};

describe("bar tokens added in stage 5", () => {
  test("the build logs no warning: a Style Dictionary warning throws", async () => {
    await expect(buildTheme()).resolves.toContain("--ls-bar-label-letter-spacing");
  });

  test("every new length carries a unit, so calc() can add it", async () => {
    const css = await buildTheme();
    const tokens = readThemeTokens("light");
    for (const [name, value] of Object.entries(LENGTHS)) {
      expect(tokens.get(`--ls-bar-${name}`)).toBe(value);
      expect(css).toContain(`--ls-bar-${name}: ${value};`);
      expect(value).toMatch(/^\d*\.?\d+(rem|px)$/);
    }
  });

  test("the letter spacing has the em unit, the opacity and the layer are plain numbers", async () => {
    const css = await buildTheme();
    expect(css).toContain("--ls-bar-label-letter-spacing: 0.025em;");
    expect(css).toContain("--ls-bar-label-opacity: 0.35;");
    expect(css).toContain("--ls-bar-z: 50;");
  });

  test("the sans font family token exists and is a system stack", async () => {
    const css = await buildTheme();
    expect(css).toContain("--ls-font-sans: system-ui, sans-serif;");
  });

  test("the dimmed colors keep their alpha and the dark scheme overrides them", () => {
    for (const name of ["label-fg", "key-fg", "key-sep-color"]) {
      expect(readThemeTokens("light").get(`--ls-bar-${name}`)).toMatch(/\/ \d+%\)$/);
      expect(readThemeTokens("dark").get(`--ls-bar-${name}`)).not.toBe(
        readThemeTokens("light").get(`--ls-bar-${name}`) ?? "",
      );
    }
  });
});
