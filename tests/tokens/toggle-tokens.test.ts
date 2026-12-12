import { describe, expect, test } from "bun:test";
import { buildTheme } from "../../scripts/build-tokens";
import { readThemeTokens } from "../helpers/theme-tokens";

const NEW_LENGTHS: Readonly<Record<string, string>> = {
  "option-padding-x": "0.625rem",
  "option-padding-y": "0.375rem",
  "option-padding-x-sm": "0.5rem",
  "option-padding-y-sm": "0.25rem",
  "option-gap": "0.375rem",
  "touch-size": "2.75rem",
};

describe("toggle tokens added in stage 6a", () => {
  test("the build logs no warning: a Style Dictionary warning throws", async () => {
    await expect(buildTheme()).resolves.toContain("--ls-toggle-touch-size");
  });

  test("the six new lengths carry a rem unit, in light and dark, and are emitted in the theme", async () => {
    const css = await buildTheme();
    for (const scheme of ["light", "dark"] as const) {
      const tokens = readThemeTokens(scheme);
      for (const [name, value] of Object.entries(NEW_LENGTHS)) {
        expect(tokens.get(`--ls-toggle-${name}`)).toBe(value);
        expect(value).toMatch(/^\d*\.?\d+rem$/);
      }
    }
    for (const [name, value] of Object.entries(NEW_LENGTHS)) {
      expect(css).toContain(`--ls-toggle-${name}: ${value};`);
    }
  });

  test("the radius tokens stay a bare 0 (square), and the mark is 6px (0.375rem)", async () => {
    const css = await buildTheme();
    expect(css).toContain("--ls-toggle-radius: 0;");
    expect(css).toContain("--ls-toggle-option-radius: 0;");
    expect(css).toContain("--ls-toggle-mark-size: 0.375rem;");
  });

  test("the active fill and its text keep the owner's colors", () => {
    expect(readThemeTokens("light").get("--ls-toggle-active-fg")).toBe("oklch(1 0 0)");
    expect(readThemeTokens("light").get("--ls-toggle-active-bg")).toBe("oklch(0.68 0.18 35)");
    expect(readThemeTokens("dark").get("--ls-toggle-active-bg")).toBe("oklch(0.70 0.18 35)");
    expect(readThemeTokens("dark").get("--ls-toggle-bg")).not.toBe(
      readThemeTokens("light").get("--ls-toggle-bg") ?? "",
    );
  });
});
