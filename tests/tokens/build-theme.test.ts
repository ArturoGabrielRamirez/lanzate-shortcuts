import { beforeAll, describe, expect, test } from "bun:test";
import { buildTheme } from "../../scripts/build-tokens";
import { readThemeTokens } from "../helpers/theme-tokens";
import type { Block } from "../helpers/types/block";

/** Splits flat CSS (no nesting except the one media query) into its blocks, in file order. */
function readBlocks(css: string): Block[] {
  const blocks: Block[] = [];
  const pattern = /([^{}]+)\{([^{}]*)\}/g;
  for (const match of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(pattern)) {
    const selector = (match[1] ?? "").trim();
    const declarations = (match[2] ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== "");
    blocks.push({ selector, declarations });
  }
  return blocks;
}

let css = "";
let blocks: Block[] = [];

beforeAll(async () => {
  css = await buildTheme();
  blocks = readBlocks(css);
});

const block = (selector: string) => {
  const found = blocks.find((candidate) => candidate.selector === selector);
  if (!found) throw new Error(`No block for ${selector}`);
  return found;
};

describe("buildTheme", () => {
  test("starts with the generated header", () => {
    expect(css.startsWith("/* Generated from tokens/tokens.json. Do not edit. */\n")).toBe(true);
  });

  test("writes every token as a --ls-* variable with its literal value", () => {
    const root = block(":root").declarations;
    for (const [name, value] of readThemeTokens("light")) {
      expect(root).toContain(`${name}: ${value};`);
    }
  });

  test("keeps oklch values untouched (the percent form too)", () => {
    expect(css).toContain("--ls-bar-bg: oklch(95.162% 0.0244 83.39 / 70%);");
    expect(css).toContain("--ls-cycle-disabled-fg: oklch(0.577 0.245 27.325);");
    expect(css).toContain("--ls-cycle-disabled-fg: oklch(0.704 0.191 22.216);");
    expect(css).not.toMatch(/(?<!oklch)\b(?:rgb|hsl|lab|lch)\(|#[0-9a-f]{3,8}\b/i);
  });

  test("writes the quoted separator as a CSS string", () => {
    expect(css).toContain('--ls-bar-separator: "\\00b7";');
  });

  test("has the owner's toggle and icon variables", () => {
    const root = block(":root").declarations;
    for (const line of [
      "--ls-toggle-gap: 0.25rem;",
      "--ls-toggle-padding: 0.25rem;",
      "--ls-toggle-border-width: 1px;",
      "--ls-toggle-option-radius: 0;",
      "--ls-toggle-mark-size: 0.375rem;",
      "--ls-toggle-letter-spacing: 0.05em;",
      "--ls-icon-size-sm: 0.875rem;",
      "--ls-icon-size-md: 1rem;",
      "--ls-icon-stroke: 2px;",
      "--ls-hint-corner-offset: -0.25rem;",
      "--ls-bar-stack-gap: 0.125rem;",
    ]) {
      expect(root).toContain(line);
    }
  });

  test("light is the default: :root declares color-scheme light", () => {
    expect(block(":root").declarations[0]).toBe("color-scheme: light;");
  });

  test("the three dark forms print identical declarations", () => {
    const dark = block(".dark").declarations;
    expect(dark[0]).toBe("color-scheme: dark;");
    expect(dark.length).toBeGreaterThan(10);
    expect(block('[data-ls-color-scheme="dark"]').declarations).toEqual(dark);
    expect(block('[data-ls-color-scheme="auto"]').declarations).toEqual(dark);
  });

  test("dark values match the dark values of tokens.json", () => {
    const declarations = block(".dark").declarations;
    const light = readThemeTokens("light");
    const dark = readThemeTokens("dark");
    for (const [name, value] of dark) {
      if (value !== light.get(name)) expect(declarations).toContain(`${name}: ${value};`);
    }
  });

  test("the light attribute block restores the light values", () => {
    const light = block('[data-ls-color-scheme="light"]').declarations;
    expect(light[0]).toBe("color-scheme: light;");
    const tokens = readThemeTokens("light");
    for (const line of light.slice(1)) {
      const [name = "", value = ""] = line.replace(/;$/, "").split(/: (.*)/s);
      expect(tokens.get(name)).toBe(value);
    }
  });

  test("blocks come in the documented order", () => {
    expect(blocks.map((candidate) => candidate.selector)).toEqual([
      ":root",
      '[data-ls-color-scheme="auto"]',
      ".dark",
      '[data-ls-color-scheme="dark"]',
      '[data-ls-color-scheme="light"]',
    ]);
    expect(css.indexOf("prefers-color-scheme")).toBeLessThan(css.indexOf(".dark {"));
  });

  test("the media query wraps only the auto selector, with no bare block and no :root:not", () => {
    expect(css.match(/@media/g)).toHaveLength(1);
    expect(css.match(/prefers-color-scheme/g)).toHaveLength(1);
    expect(css).toMatch(
      /@media \(prefers-color-scheme: dark\) \{\n {2}\[data-ls-color-scheme="auto"\] \{/,
    );
    expect(css).not.toContain(":root:not");
    expect(css).not.toMatch(/@media \(prefers-color-scheme: dark\) \{\s*:root/);
  });

  test("no unresolved reference and no empty value", () => {
    expect(css).not.toMatch(/: [^;]*\{[\w.-]+\}[^;]*;/);
    expect(css).not.toMatch(/: ;/);
  });

  test("is deterministic", async () => {
    expect(await buildTheme()).toBe(css);
  });
});

describe("tooltip variables", () => {
  const TOOLTIP_NAMES = [
    "arrow-inset",
    "arrow-radius",
    "arrow-size",
    "bg",
    "enter-duration",
    "enter-easing",
    "enter-overshoot",
    "enter-rotate-peak",
    "enter-rotate-settle",
    "enter-scale-from",
    "enter-scale-peak",
    "exit-duration",
    "exit-scale",
    "fade-in-duration",
    "fade-out-duration",
    "fg",
    "font-size",
    "gap",
    "key-border",
    "max-inline-size",
    "offset",
    "padding-x",
    "padding-y",
    "radius",
    "travel",
    "z",
  ];
  const LENGTHS = [
    "arrow-inset",
    "arrow-radius",
    "arrow-size",
    "font-size",
    "gap",
    "max-inline-size",
    "offset",
    "padding-x",
    "padding-y",
    "radius",
    "travel",
  ];
  const TIMES = ["enter-duration", "exit-duration", "fade-in-duration", "fade-out-duration"];
  const value = (name: string) => readThemeTokens("light").get(`--ls-tooltip-${name}`) ?? "";
  const tooltip = (scheme: "light" | "dark") =>
    [...readThemeTokens(scheme)].filter(([name]) => name.startsWith("--ls-tooltip-"));

  test("twenty-six --ls-tooltip-* variables are emitted in :root", () => {
    const root = block(":root").declarations;
    const names = tooltip("light").map(([name]) => name.replace("--ls-tooltip-", ""));
    expect(names.sort()).toEqual(TOOLTIP_NAMES);
    expect(TOOLTIP_NAMES).toHaveLength(26);
    for (const [name, tokenValue] of tooltip("light")) {
      expect(root).toContain(`${name}: ${tokenValue};`);
    }
  });

  test("the removed --ls-tooltip-duration is gone from the theme", () => {
    expect(css).not.toContain("--ls-tooltip-duration");
  });

  test("every length carries a unit, so calc() can add it (a bare 0 is invalid there)", () => {
    for (const name of LENGTHS) expect(value(name)).toMatch(/^-?\d*\.?\d+(px|rem|em)$/);
  });

  test("every time carries a unit", () => {
    for (const name of TIMES) expect(value(name)).toMatch(/^\d*\.?\d+(ms|s)$/);
  });

  test("the offset is 10px, never a bare number", () => {
    expect(css).toContain("--ls-tooltip-offset: 10px;");
    expect(css).not.toMatch(/--ls-tooltip-offset: \d+;/);
  });

  test("the values read from the owner's app", () => {
    expect(css).toContain("--ls-tooltip-radius: 0.25rem;");
    expect(css).toContain("--ls-tooltip-padding-x: 0.75rem;");
    expect(css).toContain("--ls-tooltip-padding-y: 0.375rem;");
    expect(css).toContain("--ls-tooltip-font-size: 0.75rem;");
    expect(css).toContain("--ls-tooltip-arrow-size: 10px;");
    expect(css).toContain("--ls-tooltip-arrow-inset: 2px;");
    expect(css).toContain("--ls-tooltip-arrow-radius: 2px;");
    expect(css).toContain("--ls-tooltip-z: 150;");
    expect(css).toContain("--ls-tooltip-fg: oklch(1 0 0);");
  });

  test("the enter and exit motion values", () => {
    expect(css).toContain("--ls-tooltip-travel: 0.375rem;");
    expect(css).toContain("--ls-tooltip-enter-duration: 340ms;");
    expect(css).toContain("--ls-tooltip-enter-easing: cubic-bezier(0.2, 0.9, 0.3, 1);");
    expect(css).toContain("--ls-tooltip-enter-scale-from: 0.92;");
    expect(css).toContain("--ls-tooltip-enter-scale-peak: 1.03;");
    expect(css).toContain("--ls-tooltip-enter-rotate-peak: -3deg;");
    expect(css).toContain("--ls-tooltip-enter-rotate-settle: 2deg;");
    expect(css).toContain("--ls-tooltip-enter-overshoot: 0.2;");
    expect(css).toContain("--ls-tooltip-exit-duration: 130ms;");
    expect(css).toContain("--ls-tooltip-exit-scale: 0.95;");
    expect(css).toContain("--ls-tooltip-fade-in-duration: 120ms;");
    expect(css).toContain("--ls-tooltip-fade-out-duration: 100ms;");
  });

  test("max-inline-size is 20rem and feeds the layout centering", () => {
    expect(css).toContain("--ls-tooltip-max-inline-size: 20rem;");
  });

  test("gap is present and the key border is translucent white", () => {
    expect(css).toContain("--ls-tooltip-gap: 0.5rem;");
    expect(css).toContain("--ls-tooltip-key-border: oklch(1 0 0 / 60%);");
  });

  test("the enter motion is expressed in the properties the keyframes use", () => {
    expect(value("enter-rotate-peak")).toMatch(/^-?\d*\.?\d+deg$/);
    expect(value("enter-rotate-settle")).toMatch(/^-?\d*\.?\d+deg$/);
    expect(Number(value("enter-scale-from"))).toBeLessThan(1);
    expect(Number(value("enter-scale-peak"))).toBeGreaterThan(1);
    expect(Number(value("exit-scale"))).toBeLessThan(1);
  });

  test.each(["light", "dark"] as const)("bg equals the accent color in the %s scheme", (scheme) => {
    const tokens = readThemeTokens(scheme);
    expect(tokens.get("--ls-tooltip-bg")).toBe(tokens.get("--ls-color-accent") ?? "missing");
  });

  test("the dark block overrides only bg among the tooltip variables", () => {
    const dark = block(".dark").declarations.filter((line) => line.startsWith("--ls-tooltip-"));
    expect(dark).toEqual(["--ls-tooltip-bg: oklch(0.70 0.18 35);"]);
  });

  test("the tooltip layer is above the bar layer", () => {
    const tokens = readThemeTokens("light");
    expect(Number(tokens.get("--ls-tooltip-z"))).toBeGreaterThan(Number(tokens.get("--ls-bar-z")));
  });
});
