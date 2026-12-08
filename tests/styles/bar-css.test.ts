import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildStyles } from "../../scripts/build-styles";
import { buildTheme } from "../../scripts/build-tokens";
import { STYLES_DIR } from "../../scripts/constants/style-files";
import {
  isWhereWrapped,
  readCssRules,
  readKeyframes,
  readVarNames,
  splitSelectors,
} from "../helpers/css-rules";

// In process, like `tooltip-css.test.ts`: reads the source file and `buildStyles()`, never `dist/`.
const source = readFileSync(join(STYLES_DIR, "bar.css"), "utf8");
const code = source.replace(/\/\*[\s\S]*?\*\//g, "");
const rules = readCssRules(source);
const built = readCssRules(buildStyles()).filter((rule) => rule.selector.includes(".ls-bar"));

const rule = (selector: string, atRule?: string) =>
  rules.find(
    (candidate) =>
      candidate.selector === selector &&
      (atRule === undefined ? candidate.atRules.length === 0 : candidate.atRules.includes(atRule)),
  );
const squash = (line: string) => line.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
const declarationsOf = (selector: string, atRule?: string) =>
  (rule(selector, atRule)?.declarations ?? []).map(squash);
const POSITIONING = /^(position|inset[\w-]*|top|bottom|left|right|z-index|translate|transform)\s*:/;
const FORCED = "@media (forced-colors: active)";
const CONTRAST = "@media (prefers-contrast: more)";

describe("bar.css registration and selectors", () => {
  test("the built sheet carries every bar rule from the source file", () => {
    expect(rules.length).toBeGreaterThan(20);
    expect(built.length).toBe(rules.length);
  });

  test("every selector is one :where(...), with any pseudo-element outside it", () => {
    const offenders = rules.flatMap((r) =>
      splitSelectors(r.selector).filter((selector) => !isWhereWrapped(selector)),
    );
    expect(offenders).toEqual([]);
    const pseudo = rules.filter((r) => r.selector.includes("::"));
    expect(pseudo.length).toBeGreaterThanOrEqual(2);
    for (const r of pseudo) expect(r.selector).toMatch(/^:where\(.*\)::before$/);
    expect(code).not.toMatch(/:where\([^)]*::/);
  });

  test("there is no !important", () => {
    expect(source).not.toContain("!important");
  });

  test("there is no animation, transition or keyframes", () => {
    expect(code).not.toMatch(/(animation|transition)\s*:/);
    expect(readKeyframes(source)).toEqual([]);
  });
});

describe("placement", () => {
  test("the fixed positions share one rule: fixed, the offset at the bottom and the bar layer", () => {
    const shared = rules.find(
      (r) =>
        r.selector.includes('data-position="bottom"') &&
        r.selector.includes('data-position="bottom-start"') &&
        r.selector.includes('data-position="bottom-end"'),
    );
    expect(shared?.declarations).toEqual([
      "position: fixed",
      "inset-block-end: var(--ls-bar-offset)",
      "z-index: var(--ls-bar-z)",
    ]);
  });

  test("bottom is centered by layout, with no translate", () => {
    expect(declarationsOf(':where(.ls-bar[data-position="bottom"])')).toEqual([
      "inset-inline: 0",
      "margin-inline: auto",
      "max-inline-size: calc(100% - 2 * var(--ls-bar-offset))",
    ]);
  });

  test("bottom-start and bottom-end use logical insets and cap max-inline-size at the viewport minus both offsets", () => {
    expect(declarationsOf(':where(.ls-bar[data-position="bottom-start"])')).toEqual([
      "inset-inline-start: var(--ls-bar-offset)",
      "max-inline-size: calc(100% - 2 * var(--ls-bar-offset))",
    ]);
    expect(declarationsOf(':where(.ls-bar[data-position="bottom-end"])')).toEqual([
      "inset-inline-end: var(--ls-bar-offset)",
      "max-inline-size: calc(100% - 2 * var(--ls-bar-offset))",
    ]);
  });

  test("the bar itself is max-content wide and capped at 100%; the corner caps come after it", () => {
    const root = declarationsOf(":where(.ls-bar)");
    expect(root).toContain("inline-size: max-content");
    expect(root).toContain("max-inline-size: 100%");
    const order = (selector: string) => rules.findIndex((r) => r.selector === selector);
    expect(order(':where(.ls-bar[data-position="bottom-start"])')).toBeGreaterThan(
      order(":where(.ls-bar)"),
    );
    expect(order(':where(.ls-bar[data-position="bottom-end"])')).toBeGreaterThan(
      order(":where(.ls-bar)"),
    );
  });

  test("static has no rule at all and the root rule has no positioning declaration", () => {
    expect(code).not.toContain('"static"');
    expect(rules.filter((r) => r.selector.includes("static"))).toEqual([]);
    expect(declarationsOf(":where(.ls-bar)").filter((line) => POSITIONING.test(line))).toEqual([]);
  });

  test("only the three fixed positions declare position, inset or z-index on the bar root", () => {
    const rootRules = rules.filter(
      (r) => r.selector.startsWith(":where(.ls-bar") && !r.selector.startsWith(":where(.ls-bar__"),
    );
    const offenders = rootRules
      .filter((r) => !r.selector.includes("data-position"))
      .filter((r) => !r.selector.includes("--"))
      .flatMap((r) => r.declarations.filter((line) => POSITIONING.test(line)));
    expect(offenders).toEqual([]);
  });

  test("no physical left or right and no transform anywhere", () => {
    expect(code).not.toMatch(/(?<![\w-])(left|right|translate|transform)\s*:/);
    expect(code).not.toMatch(/margin-(left|right)|padding-(left|right)|border-(left|right)/);
  });

  test("placement uses zero-specificity rules only, so a class of the app wins with no flag", () => {
    for (const r of rules) expect(r.selector.startsWith(":where(")).toBe(true);
  });
});

describe("tone", () => {
  const normal = ':where(.ls-bar[data-tone="normal"])';

  test("tone normal only reassigns variables: four custom properties to the full muted color, label opacity 1", () => {
    const found = rules.filter((r) => r.selector === normal);
    expect(found).toHaveLength(1);
    expect(found[0]?.atRules).toEqual([]);
    expect(found[0]?.declarations).toEqual([
      "--ls-bar-label-fg: var(--ls-color-muted)",
      "--ls-bar-key-fg: var(--ls-color-muted)",
      "--ls-bar-key-sep-color: var(--ls-color-muted)",
      "--ls-bar-label-opacity: 1",
    ]);
    for (const line of found[0]?.declarations ?? []) expect(line).toMatch(/^--ls-bar-/);
  });

  test("tone normal sets no property of its own, so a class on the bar can still override one variable", () => {
    expect(rule(normal)?.declarations.some((line) => !line.startsWith("--"))).toBe(false);
  });

  test("every variable the normal rule reassigns is one the dimmed rules read", () => {
    const reads = new Set(readVarNames(code));
    for (const name of [
      "--ls-bar-label-fg",
      "--ls-bar-key-fg",
      "--ls-bar-key-sep-color",
      "--ls-bar-label-opacity",
    ]) {
      expect(reads.has(name)).toBe(true);
    }
  });

  test("the subtle tone has no rule: it is the default values of the variables", () => {
    expect(code).not.toContain('data-tone="subtle"');
  });

  test("the normal rule comes before the rules that read the variables, so it is a plain reassignment on the bar", () => {
    const at = (selector: string) => rules.findIndex((r) => r.selector === selector);
    expect(at(normal)).toBeGreaterThan(at(":where(.ls-bar)"));
    expect(at(normal)).toBeLessThan(at(":where(.ls-bar__label)"));
  });
});

describe("hide below", () => {
  const hide = (value: string) =>
    rules.find((r) => r.selector === `:where(.ls-bar[data-hide-below="${value}"])`);

  test("touch, sm, md and lg hide with display none at the documented breakpoints; never has no rule", () => {
    for (const value of ["touch", "sm", "md", "lg"]) {
      expect(hide(value)?.declarations).toEqual(["display: none"]);
    }
    expect(hide("never")).toBeUndefined();
    expect(hide("touch")?.atRules).toEqual(["@media (hover: none) and (pointer: coarse)"]);
    expect(hide("sm")?.atRules).toEqual(["@media (max-width: 639.98px)"]);
    expect(hide("md")?.atRules).toEqual(["@media (max-width: 767.98px)"]);
    expect(hide("lg")?.atRules).toEqual(["@media (max-width: 1023.98px)"]);
  });

  test("hide rules come after the rule that sets display on the bar", () => {
    const base = rules.findIndex((r) => r.selector === ":where(.ls-bar)");
    for (const value of ["touch", "sm", "md", "lg"]) {
      expect(rules.indexOf(hide(value) as never)).toBeGreaterThan(base);
    }
  });
});

describe("variables and hard-coded values", () => {
  test("every var(--ls-*) used exists in buildTheme()", async () => {
    const theme = await buildTheme();
    const declared = new Set([...theme.matchAll(/(--ls-[\w-]+)\s*:/g)].map((match) => match[1]));
    const used = new Set(readVarNames(source));
    expect(used.size).toBeGreaterThan(15);
    expect([...used].filter((name) => !declared.has(name))).toEqual([]);
  });

  test("no literal color outside forced-colors", () => {
    const literal = /(#[0-9a-f]{3,8}\b|oklch\(|rgb\(|hsl\()/i;
    const offenders = rules
      .filter((r) => r.atRules.every((at) => !at.includes("forced-colors")))
      .flatMap((r) => r.declarations.filter((line) => literal.test(line)));
    expect(offenders).toEqual([]);
  });

  test("no literal length: the only px, rem or em values are the 1px borders", () => {
    const length = /-?\d*\.?\d+(px|rem|em|ch|vw|vh)\b/;
    const offenders = rules
      .filter((r) => !r.atRules.some((at) => at.includes("@media (max-width")))
      .flatMap((r) => r.declarations.filter((line) => length.test(line)));
    expect(offenders.sort()).toEqual([
      "border-inline-end: 1px solid var(--ls-bar-frame-border)",
      "border: 1px solid var(--ls-bar-frame-border)",
    ]);
  });

  test("the font sizes, gaps, radius and padding come from variables", () => {
    const sizing = rules
      .filter((r) => r.atRules.length === 0)
      .flatMap((r) => r.declarations)
      .filter((line) => /^(font-size|gap|padding[\w-]*|margin[\w-]*|border-radius)\s*:/.test(line));
    for (const line of sizing) {
      expect(line).toMatch(/var\(--ls-|: (0|auto)$/);
    }
  });

  test("z-index comes from the bar layer token", () => {
    expect(source).toContain("z-index: var(--ls-bar-z)");
    expect(code.match(/z-index\s*:/g)).toHaveLength(1);
  });
});

describe("layout, stacked and accessibility rules", () => {
  test("the separator dot is CSS: a ::before from --ls-bar-separator, not content in the DOM", () => {
    expect(declarationsOf(":where(.ls-bar__item + .ls-bar__item)::before")).toContain(
      "content: var(--ls-bar-separator)",
    );
    expect(
      declarationsOf(":where(.ls-bar--stacked .ls-bar__item + .ls-bar__item)::before"),
    ).toContain("content: var(--ls-bar-separator)");
  });

  test("the stacked layout puts the keys above the label with order and a column item", () => {
    expect(declarationsOf(":where(.ls-bar--stacked .ls-bar__hint)")).toEqual(["order: -1"]);
    expect(declarationsOf(":where(.ls-bar--stacked .ls-bar__item)")).toContain(
      "flex-direction: column",
    );
    expect(declarationsOf(":where(.ls-bar--stacked .ls-bar__item)")).toContain(
      "gap: var(--ls-bar-stack-gap)",
    );
  });

  test("the stacked key caps and labels read the dimming variables", () => {
    expect(declarationsOf(":where(.ls-bar--stacked .ls-bar__hint .ls-key)")).toContain(
      "color: var(--ls-bar-key-fg)",
    );
    expect(declarationsOf(":where(.ls-bar--stacked .ls-bar__entry-label)")).toContain(
      "opacity: var(--ls-bar-label-opacity)",
    );
    expect(declarationsOf(":where(.ls-bar__label)")).toContain("color: var(--ls-bar-label-fg)");
  });

  test("the sm bar only changes the entry label size", () => {
    expect(declarationsOf(":where(.ls-bar--sm .ls-bar__entry-label)")).toEqual([
      "font-size: var(--ls-font-size-md)",
    ]);
  });

  test("forced-colors uses system colors and drops the blur and the dimming", () => {
    expect(rule(":where(.ls-bar)", FORCED)?.declarations).toEqual([
      "background: Canvas",
      "color: CanvasText",
      "border-color: ButtonBorder",
      "backdrop-filter: none",
    ]);
    expect(rule(":where(.ls-bar__entry-label)", FORCED)?.declarations).toContain("opacity: 1");
  });

  test("prefers-contrast: more uses the full bar color and removes the dimming", () => {
    expect(rule(":where(.ls-bar)", CONTRAST)?.declarations).toEqual([
      "border-color: var(--ls-bar-fg)",
    ]);
    expect(rule(":where(.ls-bar__label, .ls-bar__entry-label)", CONTRAST)?.declarations).toEqual([
      "color: var(--ls-bar-fg)",
      "opacity: 1",
    ]);
  });
});
