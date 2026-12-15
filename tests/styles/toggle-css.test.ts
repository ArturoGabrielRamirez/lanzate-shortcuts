import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildStyles } from "../../scripts/build-styles";
import { buildTheme } from "../../scripts/build-tokens";
import { STYLE_FILES, STYLES_DIR } from "../../scripts/constants/style-files";
import {
  isWhereWrapped,
  readCssRules,
  readKeyframes,
  readVarNames,
  splitSelectors,
} from "../helpers/css-rules";

// In process, like `bar-css.test.ts`: reads the source file and `buildStyles()`, never `dist/`.
const source = readFileSync(join(STYLES_DIR, "toggle.css"), "utf8");
const code = source.replace(/\/\*[\s\S]*?\*\//g, "");
const rules = readCssRules(source);
// The file also holds the cycle, select, icon and visually hidden rules (stage 6b), so the built sheet is matched on all of them.
const OWN_SELECTOR = /\.ls-(toggle|cycle|select|mode-icon|visually-hidden)/;
const built = readCssRules(buildStyles()).filter((rule) => OWN_SELECTOR.test(rule.selector));

const rule = (selector: string, atRule?: string) =>
  rules.find(
    (candidate) =>
      candidate.selector === selector &&
      (atRule === undefined ? candidate.atRules.length === 0 : candidate.atRules.includes(atRule)),
  );
const declarationsOf = (selector: string, atRule?: string) =>
  rule(selector, atRule)?.declarations ?? [];
const FORCED = "@media (forced-colors: active)";
const CONTRAST = "@media (prefers-contrast: more)";
const COARSE = "@media (pointer: coarse)";
const TRAY = ":where(.ls-toggle)";
const OPTION = ":where(.ls-toggle__option)";
const ACTIVE = ":where(.ls-toggle__option[data-active])";

describe("toggle.css registration and selectors", () => {
  test("toggle is the last style file, after bar, and the built sheet carries every rule of the file", () => {
    expect(STYLE_FILES.at(-1)).toBe("toggle");
    expect(STYLE_FILES.indexOf("toggle")).toBeGreaterThan(STYLE_FILES.indexOf("bar"));
    expect(rules.length).toBeGreaterThan(10);
    expect(built.length).toBe(rules.length);
  });

  test("every selector is one :where(...), with any pseudo-element outside it", () => {
    const offenders = rules.flatMap((r) =>
      splitSelectors(r.selector).filter((selector) => !isWhereWrapped(selector)),
    );
    expect(offenders).toEqual([]);
    const pseudo = rules.filter((r) => r.selector.includes("::"));
    expect(pseudo.length).toBeGreaterThanOrEqual(1);
    for (const r of pseudo) expect(r.selector).toMatch(/^:where\(.*\)::before$/);
    expect(code).not.toMatch(/:where\([^)]*::/);
  });

  test("there is no !important, animation, transition or keyframes", () => {
    expect(source).not.toContain("!important");
    expect(code).not.toMatch(/(animation|transition)\s*:/);
    expect(readKeyframes(source)).toEqual([]);
  });
});

describe("tray, option and mark declarations", () => {
  test("the tray is a muted inline-flex box with a border, padding and gap from the toggle tokens", () => {
    const tray = declarationsOf(TRAY);
    for (const line of [
      "display: inline-flex",
      "gap: var(--ls-toggle-gap)",
      "padding: var(--ls-toggle-padding)",
      "background: var(--ls-toggle-bg)",
      "border: var(--ls-toggle-border-width) solid var(--ls-color-border)",
      "border-radius: var(--ls-toggle-radius)",
    ]) {
      expect(tray).toContain(line);
    }
  });

  test("the options are square through --ls-toggle-option-radius, with the letter spacing token", () => {
    const declarations = declarationsOf(OPTION);
    expect(declarations).toContain("border-radius: var(--ls-toggle-option-radius)");
    expect(declarations).toContain("letter-spacing: var(--ls-toggle-letter-spacing)");
    expect(declarations).toContain(
      "padding: var(--ls-toggle-option-padding-y) var(--ls-toggle-option-padding-x)",
    );
    expect(declarations).toContain("gap: var(--ls-toggle-option-gap)");
    // A transparent border is always there, so the active fill never shifts the layout.
    expect(declarations).toContain("border: var(--ls-toggle-border-width) solid transparent");
  });

  test("the sm size only changes the option padding", () => {
    expect(declarationsOf(":where(.ls-toggle--sm .ls-toggle__option)")).toEqual([
      "padding: var(--ls-toggle-option-padding-y-sm) var(--ls-toggle-option-padding-x-sm)",
    ]);
  });

  test("the active option fills with the active tokens", () => {
    expect(declarationsOf(ACTIVE)).toEqual([
      "background: var(--ls-toggle-active-bg)",
      "border-color: var(--ls-toggle-active-bg)",
      "color: var(--ls-toggle-active-fg)",
    ]);
  });

  test("the 6px mark is a ::before on [data-active], in flow, in the text color", () => {
    expect(declarationsOf(`${ACTIVE}::before`)).toEqual([
      'content: ""',
      "flex-shrink: 0",
      "inline-size: var(--ls-toggle-mark-size)",
      "block-size: var(--ls-toggle-mark-size)",
      "background: currentColor",
    ]);
    const tokens = readFileSync(join(STYLES_DIR, "../../tokens/tokens.json"), "utf8");
    expect(tokens).toContain('"mark-size"');
    // The only absolutely positioned rule in the file is the visually hidden clip pattern (stage 6b).
    const absolute = rules
      .filter((r) => r.declarations.includes("position: absolute"))
      .map((r) => r.selector);
    expect(absolute).toEqual([":where(.ls-visually-hidden)"]);
    expect(
      rules
        .filter((r) => r.selector.includes(".ls-toggle"))
        .some((r) => r.declarations.some((line) => line.startsWith("position"))),
    ).toBe(false);
  });

  test("the mark has no radius of its own, so it stays square", () => {
    expect(
      declarationsOf(`${ACTIVE}::before`).some((line) => line.startsWith("border-radius")),
    ).toBe(false);
  });

  test("hover only touches the inactive options, and the focus ring uses the focus color", () => {
    const HOVER_RULE = ":where(.ls-toggle__option:hover:not([data-active]))";
    // Inside @media (hover: hover) only, so a touch device gets no sticky hover (like the cycle and the select).
    expect(rule(HOVER_RULE)).toBeUndefined();
    expect(rule(HOVER_RULE, "@media (hover: hover)")?.atRules).toEqual(["@media (hover: hover)"]);
    expect(rule(HOVER_RULE, "@media (hover: hover)")?.declarations).toEqual([
      "color: var(--ls-color-text)",
      "border-color: var(--ls-color-border)",
    ]);
    expect(declarationsOf(":where(.ls-toggle__option:focus-visible)")).toEqual([
      "outline: 2px solid var(--ls-color-focus)",
      "outline-offset: 2px",
    ]);
  });
});

describe("media blocks", () => {
  test("pointer: coarse raises the option height to the touch size token", () => {
    expect(rule(OPTION, COARSE)?.declarations).toEqual([
      "min-block-size: var(--ls-toggle-touch-size)",
    ]);
  });

  test("forced-colors uses system colors on the tray, the options and the active option", () => {
    expect(rule(TRAY, FORCED)?.declarations).toEqual([
      "background: Canvas",
      "color: CanvasText",
      "border-color: ButtonBorder",
    ]);
    expect(rule(OPTION, FORCED)?.declarations).toEqual([
      "color: ButtonText",
      "border-color: ButtonBorder",
    ]);
    expect(rule(ACTIVE, FORCED)?.declarations).toEqual([
      "background: Highlight",
      "border-color: Highlight",
      "color: HighlightText",
    ]);
  });

  test("prefers-contrast: more draws borders and text in the full text color", () => {
    expect(rule(TRAY, CONTRAST)?.declarations).toEqual(["border-color: var(--ls-color-text)"]);
    expect(rule(OPTION, CONTRAST)?.declarations).toEqual(["color: var(--ls-color-text)"]);
    expect(rule(":where(.ls-toggle__option:not([data-active]))", CONTRAST)?.declarations).toEqual([
      "border-color: var(--ls-color-text)",
    ]);
  });

  test("the media blocks come after the base rules they override", () => {
    const at = (selector: string, atRule?: string) =>
      rules.findIndex(
        (r) =>
          r.selector === selector && (atRule ? r.atRules.includes(atRule) : r.atRules.length === 0),
      );
    expect(at(OPTION, COARSE)).toBeGreaterThan(at(OPTION));
    expect(at(OPTION, FORCED)).toBeGreaterThan(at(OPTION));
    expect(at(ACTIVE, FORCED)).toBeGreaterThan(at(ACTIVE));
    expect(at(TRAY, CONTRAST)).toBeGreaterThan(at(TRAY));
  });
});

describe("variables and hard-coded values", () => {
  test("every var(--ls-*) used exists in buildTheme()", async () => {
    const theme = await buildTheme();
    const declared = new Set([...theme.matchAll(/(--ls-[\w-]+)\s*:/g)].map((match) => match[1]));
    const used = new Set(readVarNames(source));
    expect(used.size).toBeGreaterThan(10);
    expect([...used].filter((name) => !declared.has(name))).toEqual([]);
  });

  test("every --ls-toggle-* token is read by toggle.css", async () => {
    const theme = await buildTheme();
    const declared = [...theme.matchAll(/(--ls-toggle-[\w-]+)\s*:/g)].map(
      (match) => match[1] as string,
    );
    const used = new Set(readVarNames(source));
    expect(declared.length).toBeGreaterThanOrEqual(15);
    expect(declared.filter((name) => !used.has(name))).toEqual([]);
  });

  test("it reads only --ls-* variables: no other custom property", () => {
    expect(readVarNames(source).filter((name) => !name.startsWith("--ls-"))).toEqual([]);
  });

  test("no literal color outside forced-colors, and the forced-colors block uses system keywords only", () => {
    const literal = /(#[0-9a-f]{3,8}\b|oklch\(|rgb\(|hsl\()/i;
    const offenders = rules
      .filter((r) => r.atRules.every((at) => !at.includes("forced-colors")))
      .flatMap((r) => r.declarations.filter((line) => literal.test(line)));
    expect(offenders).toEqual([]);
    const forced = rules
      .filter((r) => r.atRules.some((at) => at.includes("forced-colors")))
      .flatMap((r) => r.declarations);
    for (const line of forced) {
      expect(line).toMatch(
        /: (Canvas|CanvasText|ButtonBorder|ButtonText|Highlight|HighlightText)$/,
      );
    }
  });

  test("no literal length except the 2px focus rings and the 1px of the clip pattern", () => {
    const length = /-?\d*\.?\d+(px|rem|em|ch|vw|vh)\b/;
    const offenders = rules.flatMap((r) =>
      r.declarations.filter((line) => length.test(line)).map((line) => `${r.selector} { ${line} }`),
    );
    expect(offenders).toEqual([
      ":where(.ls-toggle__option:focus-visible) { outline: 2px solid var(--ls-color-focus) }",
      ":where(.ls-toggle__option:focus-visible) { outline-offset: 2px }",
      ":where(.ls-cycle:focus-visible) { outline: 2px solid var(--ls-color-focus) }",
      ":where(.ls-cycle:focus-visible) { outline-offset: 2px }",
      ":where(.ls-select:focus-visible) { outline: 2px solid var(--ls-color-focus) }",
      ":where(.ls-select:focus-visible) { outline-offset: 2px }",
      ":where(.ls-visually-hidden) { inline-size: 1px }",
      ":where(.ls-visually-hidden) { block-size: 1px }",
    ]);
  });

  test("sizing declarations come from variables (the bare 0 radius lives in the token, not here)", () => {
    const sizing = rules
      .flatMap((r) => r.declarations)
      .filter((line) => /^(font-size|gap|padding[\w-]*|margin[\w-]*|border-radius)\s*:/.test(line));
    expect(sizing.length).toBeGreaterThan(5);
    for (const line of sizing) expect(line).toMatch(/var\(--ls-/);
  });
});
