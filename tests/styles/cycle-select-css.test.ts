import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildStyles } from "../../scripts/build-styles";
import { buildTheme } from "../../scripts/build-tokens";
import { STYLES_DIR } from "../../scripts/constants/style-files";
import { isWhereWrapped, readCssRules, readVarNames, splitSelectors } from "../helpers/css-rules";

// In process, like `toggle-css.test.ts`: the cycle, select, icon and visually hidden rules live in `toggle.css`.
const source = readFileSync(join(STYLES_DIR, "toggle.css"), "utf8");
const rules = readCssRules(source).map((r) => ({
  ...r,
  selector: r.selector.replace(/\s+/g, " "),
}));
const NEW_SELECTOR = /\.ls-(cycle|select|mode-icon|visually-hidden)/;
const fresh = rules.filter((r) => NEW_SELECTOR.test(r.selector));

const HOVER = "@media (hover: hover)";
const FORCED = "@media (forced-colors: active)";
const CONTRAST = "@media (prefers-contrast: more)";
const COARSE = "@media (pointer: coarse)";
const rule = (selector: string, atRule?: string) =>
  rules.find(
    (candidate) =>
      candidate.selector === selector &&
      (atRule === undefined ? candidate.atRules.length === 0 : candidate.atRules.includes(atRule)),
  );
const declarationsOf = (selector: string, atRule?: string) =>
  rule(selector, atRule)?.declarations ?? [];
const indexOf = (selector: string, atRule?: string) =>
  rules.findIndex(
    (r) =>
      r.selector === selector &&
      (atRule === undefined ? r.atRules.length === 0 : r.atRules.includes(atRule)),
  );
const DISABLED = ':where(.ls-cycle[data-active-mode="disabled"])';

describe("cycle, select, icon and visually hidden: structure", () => {
  test("the new rules exist and the built sheet carries every one of them", () => {
    expect(fresh.length).toBeGreaterThanOrEqual(15);
    const built = readCssRules(buildStyles()).filter((r) => NEW_SELECTOR.test(r.selector));
    expect(built.length).toBe(fresh.length);
  });

  test("every selector is one :where(...), with pseudo-elements outside it", () => {
    const offenders = fresh.flatMap((r) =>
      splitSelectors(r.selector).filter((selector) => !isWhereWrapped(selector)),
    );
    expect(offenders).toEqual([]);
    expect(fresh.filter((r) => /:where\([^)]*::/.test(r.selector))).toEqual([]);
  });

  test("no !important anywhere in the file", () => {
    expect(source).not.toContain("!important");
  });
});

describe("cycle declarations", () => {
  test("the button has the tray look and the cycle size and radius tokens", () => {
    const declarations = declarationsOf(":where(.ls-cycle)");
    for (const line of [
      "min-inline-size: var(--ls-cycle-size)",
      "min-block-size: var(--ls-cycle-size)",
      "padding: var(--ls-toggle-padding)",
      "background: var(--ls-toggle-bg)",
      "border: var(--ls-toggle-border-width) solid var(--ls-color-border)",
      "border-radius: var(--ls-cycle-radius)",
      "color: var(--ls-color-text)",
    ]) {
      expect(declarations).toContain(line);
    }
  });

  test("it anchors the absolutely positioned visually hidden label", () => {
    expect(declarationsOf(":where(.ls-cycle)")).toContain("position: relative");
  });

  test("the sm size drops the minimum box", () => {
    expect(declarationsOf(":where(.ls-cycle--sm)")).toEqual([
      "min-inline-size: 0",
      "min-block-size: 0",
    ]);
  });

  test("the disabled look sets color and border to --ls-cycle-disabled-fg on [data-active-mode=disabled]", () => {
    expect(declarationsOf(DISABLED)).toEqual([
      "color: var(--ls-cycle-disabled-fg)",
      "border-color: var(--ls-cycle-disabled-fg)",
    ]);
  });

  test("the disabled rule comes after the hover rule, so the destructive border wins on hover", () => {
    expect(indexOf(":where(.ls-cycle:hover)", HOVER)).toBeGreaterThan(-1);
    expect(indexOf(DISABLED)).toBeGreaterThan(indexOf(":where(.ls-cycle:hover)", HOVER));
  });

  test("no other mode changes the cycle color", () => {
    const colorRules = rules.filter(
      (r) => r.selector.includes("data-active-mode") && r.atRules.length === 0,
    );
    expect(colorRules.map((r) => r.selector)).toEqual([DISABLED]);
  });

  test("the focus ring uses the focus color and an outline", () => {
    expect(declarationsOf(":where(.ls-cycle:focus-visible)")).toEqual([
      "outline: 2px solid var(--ls-color-focus)",
      "outline-offset: 2px",
    ]);
  });
});

describe("icon, select and visually hidden declarations", () => {
  test("the icon takes size, stroke and rounding from variables and no color of its own", () => {
    const declarations = declarationsOf(":where(.ls-mode-icon)");
    expect(declarations).toContain("inline-size: var(--ls-icon-size-md)");
    expect(declarations).toContain("block-size: var(--ls-icon-size-md)");
    expect(declarations).toContain("stroke-width: var(--ls-icon-stroke)");
    expect(declarations.some((line) => /^(stroke|color|fill)\s*:/.test(line))).toBe(false);
  });

  test("the sm cycle uses the small icon size", () => {
    expect(declarationsOf(":where(.ls-cycle--sm .ls-mode-icon)")).toEqual([
      "inline-size: var(--ls-icon-size-sm)",
      "block-size: var(--ls-icon-size-sm)",
    ]);
  });

  test("the select has the tray look and keeps the native arrow (no appearance reset)", () => {
    const declarations = declarationsOf(":where(.ls-select)");
    expect(declarations).toContain("background: var(--ls-toggle-bg)");
    expect(declarations).toContain(
      "border: var(--ls-toggle-border-width) solid var(--ls-color-border)",
    );
    expect(declarations).toContain("border-radius: var(--ls-toggle-option-radius)");
    expect(declarations.some((line) => line.startsWith("appearance"))).toBe(false);
    expect(declarationsOf(":where(.ls-select:focus-visible)")).toEqual([
      "outline: 2px solid var(--ls-color-focus)",
      "outline-offset: 2px",
    ]);
  });

  test("the visually hidden class is the clip pattern and never display: none", () => {
    const declarations = declarationsOf(":where(.ls-visually-hidden)");
    expect(declarations).toEqual([
      "position: absolute",
      "inline-size: 1px",
      "block-size: 1px",
      "overflow: hidden",
      "clip-path: inset(50%)",
      "white-space: nowrap",
      "border: 0",
    ]);
    for (const r of rules) {
      expect(r.declarations.some((line) => /^display\s*:\s*none$/.test(line))).toBe(false);
      expect(r.declarations.some((line) => /^visibility\s*:\s*hidden$/.test(line))).toBe(false);
    }
  });
});

describe("media blocks of the new controls", () => {
  test("the new hover rules are inside @media (hover: hover) and nowhere else", () => {
    const hovers = fresh.filter((r) => r.selector.includes(":hover"));
    expect(hovers.map((r) => r.selector).sort()).toEqual([
      ":where(.ls-cycle:hover)",
      ":where(.ls-select:hover)",
    ]);
    for (const r of hovers) {
      expect(r.atRules).toEqual([HOVER]);
      expect(r.declarations).toEqual(["border-color: var(--ls-color-text)"]);
    }
  });

  test("pointer: coarse raises the cycle and select to the touch size", () => {
    expect(declarationsOf(":where(.ls-cycle), :where(.ls-select)", COARSE)).toEqual([
      "min-block-size: var(--ls-toggle-touch-size)",
    ]);
    expect(declarationsOf(":where(.ls-cycle)", COARSE)).toEqual([
      "min-inline-size: var(--ls-toggle-touch-size)",
    ]);
  });

  test("forced-colors uses system colors on the cycle and select", () => {
    expect(declarationsOf(":where(.ls-cycle), :where(.ls-select)", FORCED)).toEqual([
      "background: Canvas",
      "color: ButtonText",
      "border-color: ButtonBorder",
    ]);
  });

  test("prefers-contrast: more draws the border in the text color, except on the disabled cycle", () => {
    const selector = ':where(.ls-cycle:not([data-active-mode="disabled"])), :where(.ls-select)';
    expect(declarationsOf(selector, CONTRAST)).toEqual(["border-color: var(--ls-color-text)"]);
  });

  test("the media blocks come after the base rules they override", () => {
    const baseCycle = indexOf(":where(.ls-cycle)");
    const baseSelect = indexOf(":where(.ls-select)");
    expect(indexOf(":where(.ls-cycle), :where(.ls-select)", COARSE)).toBeGreaterThan(baseSelect);
    expect(indexOf(":where(.ls-cycle), :where(.ls-select)", FORCED)).toBeGreaterThan(baseSelect);
    expect(indexOf(":where(.ls-cycle)", COARSE)).toBeGreaterThan(baseCycle);
    expect(indexOf(":where(.ls-cycle--sm)")).toBeGreaterThan(baseCycle);
  });
});

describe("variables of the new controls", () => {
  test("every var(--ls-*) the new rules use exists in buildTheme()", async () => {
    const theme = await buildTheme();
    const declared = new Set([...theme.matchAll(/(--ls-[\w-]+)\s*:/g)].map((match) => match[1]));
    const used = new Set(fresh.flatMap((r) => readVarNames(`${r.declarations.join(";")}`)));
    expect(used.size).toBeGreaterThan(10);
    expect([...used].filter((name) => !declared.has(name))).toEqual([]);
    for (const name of [
      "--ls-cycle-disabled-fg",
      "--ls-cycle-size",
      "--ls-cycle-radius",
      "--ls-icon-stroke",
    ]) {
      expect(used.has(name)).toBe(true);
    }
  });

  test("no literal color outside the forced-colors block", () => {
    const literal = /(#[0-9a-f]{3,8}\b|oklch\(|rgb\(|hsl\()/i;
    const offenders = fresh
      .filter((r) => r.atRules.every((at) => !at.includes("forced-colors")))
      .flatMap((r) => r.declarations.filter((line) => literal.test(line)));
    expect(offenders).toEqual([]);
  });
});
