import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildStyles } from "../../scripts/build-styles";
import { buildTheme } from "../../scripts/build-tokens";
import { STYLE_FILES, STYLES_DIR } from "../../scripts/constants/style-files";
import { isWhereWrapped, readCssRules, readVarNames, splitSelectors } from "../helpers/css-rules";

// In process, like `styles-css.test.ts`: never reads `dist/`.
const read = (name: string) => readFileSync(join(STYLES_DIR, `${name}.css`), "utf8");
const badgeRules = readCssRules(read("badge"));
const withRules = readCssRules(read("with-shortcut"));
const all = readCssRules(buildStyles());

const CORNERS = ["top-start", "top-end", "bottom-start", "bottom-end"] as const;
const placement = (value: string) =>
  withRules.find(
    (rule) => rule.selector === `:where(.ls-with-shortcut__hint[data-placement="${value}"])`,
  );

describe("STYLE_FILES order", () => {
  test("badge and with-shortcut come after base and hint, in that order", () => {
    expect(STYLE_FILES.slice(0, 4)).toEqual(["base", "hint", "badge", "with-shortcut"]);
  });

  test("the built stylesheet holds the files in that order", () => {
    const css = buildStyles();
    const at = (text: string) => css.indexOf(text);
    expect(at(":where(.ls-hint)")).toBeLessThan(at(":where(.ls-badge)"));
    expect(at(":where(.ls-badge)")).toBeLessThan(at(":where(.ls-with-shortcut)"));
  });
});

describe("every selector of the two files is :where-wrapped", () => {
  test.each([
    ["badge.css", badgeRules],
    ["with-shortcut.css", withRules],
  ] as const)("%s", (_name, rules) => {
    expect(rules.length).toBeGreaterThan(3);
    const offenders = rules.flatMap((rule) =>
      splitSelectors(rule.selector).filter((selector) => !isWhereWrapped(selector)),
    );
    expect(offenders).toEqual([]);
  });

  test("no !important anywhere in the two files", () => {
    expect(read("badge") + read("with-shortcut")).not.toContain("!important");
  });

  test("every var(--ls-*) used exists in buildTheme()", async () => {
    const theme = await buildTheme();
    const declared = new Set([...theme.matchAll(/(--ls-[\w-]+)\s*:/g)].map((match) => match[1]));
    const used = new Set(readVarNames(read("badge") + read("with-shortcut")));
    expect(used.has("--ls-hint-corner-offset")).toBe(true);
    expect([...used].filter((name) => !declared.has(name))).toEqual([]);
  });

  test("the corner offset token is the owner-confirmed -4px (written as -0.25rem)", async () => {
    const theme = await buildTheme();
    expect(theme).toMatch(/--ls-hint-corner-offset:\s*-0\.25rem;/);
  });
});

describe("corner rules", () => {
  test("the wrapper is the positioning box", () => {
    const box = withRules.find((rule) => rule.selector === ":where(.ls-with-shortcut)");
    expect(box?.declarations).toEqual(["position: relative", "display: inline-block"]);
  });

  test("the four corners share one :where rule that takes the badge out of flow and out of the hit area", () => {
    const shared = withRules.find((rule) =>
      splitSelectors(rule.selector).includes(
        ':where(.ls-with-shortcut__hint[data-placement="top-start"])',
      ),
    );
    const selectors = splitSelectors(shared?.selector ?? "");
    expect(selectors).toHaveLength(4);
    for (const corner of CORNERS) {
      expect(selectors).toContain(`:where(.ls-with-shortcut__hint[data-placement="${corner}"])`);
    }
    expect(shared?.declarations).toEqual(["position: absolute", "pointer-events: none"]);
  });

  test.each(CORNERS)("%s uses logical insets from the corner offset variable", (corner) => {
    const [block, side] = corner.split("-") as ["top" | "bottom", "start" | "end"];
    expect(placement(corner)?.declarations).toEqual([
      `inset-block-${block === "top" ? "start" : "end"}: var(--ls-hint-corner-offset)`,
      `inset-inline-${side}: var(--ls-hint-corner-offset)`,
    ]);
  });

  test("no physical left, right, top or bottom property is used (RTL flips)", () => {
    const declarations = withRules.flatMap((rule) => rule.declarations);
    expect(declarations.filter((line) => /^(left|right|top|bottom)\s*:/.test(line))).toEqual([]);
  });

  test("the end rule keeps the hint in flow with the offset margin and no positioning", () => {
    const end = withRules.find(
      (rule) => rule.selector === ':where(.ls-with-shortcut__hint[data-placement="end"])',
    );
    expect(end?.declarations).toEqual([
      "margin-inline-start: var(--ls-hint-offset)",
      "vertical-align: middle",
    ]);
  });

  test("no rule hides or empties the wrapper: only the badge hides on small screens", () => {
    const hidesWrapper = withRules.filter(
      (rule) =>
        rule.declarations.some((line) => /^display:\s*none$/.test(line)) ||
        rule.atRules.some((at) => at.includes("hover: none")),
    );
    expect(hidesWrapper).toEqual([]);
    const hidingSelectors = all
      .filter((rule) => rule.declarations.includes("display: none"))
      .map((rule) => rule.selector);
    expect(hidingSelectors.some((selector) => selector.includes("ls-with-shortcut"))).toBe(false);
  });
});

describe("badge rules", () => {
  const hide = (value: string) =>
    badgeRules.find((rule) => rule.selector === `:where(.ls-badge[data-hide-below="${value}"])`);

  test("hideBelow rules hide with display: none and use the documented queries", () => {
    for (const value of ["touch", "sm", "md", "lg"]) {
      expect(hide(value)?.declarations).toEqual(["display: none"]);
    }
    expect(hide("touch")?.atRules).toEqual(["@media (hover: none) and (pointer: coarse)"]);
    expect(hide("sm")?.atRules).toEqual(["@media (max-width: 639.98px)"]);
    expect(hide("md")?.atRules).toEqual(["@media (max-width: 767.98px)"]);
    expect(hide("lg")?.atRules).toEqual(["@media (max-width: 1023.98px)"]);
    expect(hide("never")).toBeUndefined();
  });

  test("hide rules come after the display rule of the badge, so they win at equal specificity", () => {
    const base = badgeRules.findIndex((rule) => rule.selector === ":where(.ls-badge)");
    expect(
      badgeRules.find((rule) => rule.selector === ":where(.ls-badge)")?.declarations,
    ).toContain("display: inline-flex");
    for (const value of ["touch", "sm", "md", "lg"]) {
      expect(badgeRules.indexOf(hide(value) as never)).toBeGreaterThan(base);
    }
  });

  test("forced-colors and prefers-contrast blocks exist", () => {
    expect(badgeRules.some((rule) => rule.atRules.includes("@media (forced-colors: active)"))).toBe(
      true,
    );
    expect(
      badgeRules.some((rule) => rule.atRules.includes("@media (prefers-contrast: more)")),
    ).toBe(true);
  });

  test("the key cap is a square with a minimum inline size, so a long key can grow", () => {
    const key = badgeRules.find((rule) => rule.selector === ":where(.ls-badge .ls-key)");
    expect(key?.declarations).toContain("min-inline-size: var(--ls-badge-size)");
    expect(key?.declarations).toContain("block-size: var(--ls-badge-size)");
  });
});
