import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildStyles } from "../../scripts/build-styles";
import { buildTheme } from "../../scripts/build-tokens";
import { STYLE_FILES, STYLES_DIR, STYLES_HEADER } from "../../scripts/constants/style-files";
import { isWhereWrapped, readCssRules, readVarNames, splitSelectors } from "../helpers/css-rules";

// In process: never reads `dist/`, so it passes on a fresh clone under a plain `bun test`.
const styles = buildStyles();
const rules = readCssRules(styles);

describe("buildStyles", () => {
  test("starts with the generated header", () => {
    expect(styles.startsWith(`${STYLES_HEADER}\n`)).toBe(true);
  });

  test("the list is explicit and starts with base then hint", () => {
    expect(STYLE_FILES.slice(0, 2)).toEqual(["base", "hint"]);
  });

  test("concatenates the files in STYLE_FILES order", () => {
    let from = 0;
    for (const name of STYLE_FILES) {
      const text = readFileSync(join(STYLES_DIR, `${name}.css`), "utf8").trim();
      const at = styles.indexOf(text, from);
      expect(at).toBeGreaterThanOrEqual(from);
      from = at + text.length;
    }
  });

  test("base rules come before hint rules", () => {
    expect(styles.indexOf(":where(.ls-hint)")).toBeGreaterThan(styles.indexOf("box-sizing"));
  });

  test("ends with exactly one newline", () => {
    expect(styles.endsWith("}\n")).toBe(true);
    expect(styles.endsWith("\n\n")).toBe(false);
  });

  test("every listed file exists and every css file in src/styles is listed", () => {
    const listed = new Set(STYLE_FILES);
    const onDisk = [...new Bun.Glob("*.css").scanSync({ cwd: STYLES_DIR })].map((file) =>
      file.replace(/\.css$/, ""),
    );
    expect([...listed].sort()).toEqual(onDisk.sort());
  });

  test("is deterministic", () => {
    expect(buildStyles()).toBe(styles);
  });
});

describe("every selector is wrapped in :where()", () => {
  test("the stylesheet has style rules to check", () => {
    expect(rules.length).toBeGreaterThan(10);
  });

  test("each selector of each rule, media blocks included, is one :where(...)", () => {
    const offenders: string[] = [];
    for (const rule of rules) {
      for (const selector of splitSelectors(rule.selector)) {
        if (!isWhereWrapped(selector)) offenders.push(selector);
      }
    }
    expect(offenders).toEqual([]);
  });

  test("the checker itself rejects unwrapped and half-wrapped selectors", () => {
    expect(isWhereWrapped(".ls-hint")).toBe(false);
    expect(isWhereWrapped(":where(.a) .b")).toBe(false);
    expect(isWhereWrapped(":where(.a):hover")).toBe(false);
    expect(isWhereWrapped(":where(.a, .b *)")).toBe(true);
    expect(splitSelectors(":where(.a, .b), :where(.c)")).toEqual([":where(.a, .b)", ":where(.c)"]);
  });
});

describe("variables", () => {
  test("every var(--ls-*) used exists in the buildTheme() output", async () => {
    const theme = await buildTheme();
    const declared = new Set([...theme.matchAll(/(--ls-[\w-]+)\s*:/g)].map((match) => match[1]));
    const used = new Set(readVarNames(styles));
    expect(used.size).toBeGreaterThan(5);
    const missing = [...used].filter((name) => !declared.has(name));
    expect(missing).toEqual([]);
  });

  test("no visual value is hard-coded: colors, lengths and font sizes come from --ls-* variables", () => {
    const literal = /(#[0-9a-f]{3,8}\b|oklch\(|rgb\(|hsl\()/i;
    const offenders = rules
      .filter((rule) => rule.atRules.every((at) => !at.includes("forced-colors")))
      .flatMap((rule) => rule.declarations.filter((line) => literal.test(line)));
    expect(offenders).toEqual([]);
  });
});

describe("hint rules", () => {
  const hintRules = rules.filter((rule) => rule.selector.includes(".ls-hint"));
  const hide = (value: string) =>
    rules.find((rule) => rule.selector === `:where(.ls-hint[data-hide-below="${value}"])`);

  test("hideBelow rules exist for touch, sm, md and lg and hide with display: none", () => {
    for (const value of ["touch", "sm", "md", "lg"]) {
      expect(hide(value)?.declarations).toEqual(["display: none"]);
    }
  });

  test("there is no rule for never (it never hides)", () => {
    expect(hide("never")).toBeUndefined();
  });

  test("the breakpoints match the documented widths", () => {
    expect(hide("sm")?.atRules).toEqual(["@media (max-width: 639.98px)"]);
    expect(hide("md")?.atRules).toEqual(["@media (max-width: 767.98px)"]);
    expect(hide("lg")?.atRules).toEqual(["@media (max-width: 1023.98px)"]);
    expect(hide("touch")?.atRules).toEqual(["@media (hover: none) and (pointer: coarse)"]);
  });

  test("hide rules come after the display rule of the hint, so they win at equal specificity", () => {
    const base = rules.findIndex((rule) => rule.selector === ":where(.ls-hint)");
    for (const value of ["touch", "sm", "md", "lg"]) {
      expect(rules.indexOf(hide(value) as never)).toBeGreaterThan(base);
    }
  });

  test("forced-colors and prefers-contrast blocks exist", () => {
    expect(hintRules.some((rule) => rule.atRules.includes("@media (forced-colors: active)"))).toBe(
      true,
    );
    expect(hintRules.some((rule) => rule.atRules.includes("@media (prefers-contrast: more)"))).toBe(
      true,
    );
  });

  test("the key cap reads its look only from variables (override --ls-radius needs no !important)", () => {
    const key = rules.find((rule) => rule.selector === ":where(.ls-key)");
    expect(key?.declarations).toContain("border-radius: var(--ls-key-radius)");
    expect(styles).not.toContain("!important");
  });
});

describe("base rules", () => {
  const base = rules.find((rule) => rule.declarations.includes("box-sizing: border-box"));

  test("a box-sizing rule exists and matches every ls-* element, not one component", () => {
    expect(base).toBeDefined();
    expect(base?.selector).toBe(':where([class^="ls-"], [class*=" ls-"])');
  });
});

describe("pseudo-elements", () => {
  const sheets: Record<string, string> = { "buildStyles()": styles };
  const distPath = join(import.meta.dir, "..", "..", "dist", "styles.css");
  if (existsSync(distPath)) sheets["dist/styles.css"] = readFileSync(distPath, "utf8");

  for (const [name, css] of Object.entries(sheets)) {
    test(`${name}: no :where() contains a pseudo-element (the browser would drop the rule)`, () => {
      const offenders = readCssRules(css).flatMap((rule) =>
        splitSelectors(rule.selector).filter((selector) => /:where\([^)]*::/.test(selector)),
      );
      expect(offenders).toEqual([]);
    });

    test(`${name}: every pseudo-element rule is :where(...)::name`, () => {
      const pseudo = readCssRules(css).flatMap((rule) =>
        splitSelectors(rule.selector).filter((selector) => selector.includes("::")),
      );
      expect(pseudo.length).toBeGreaterThan(0);
      const offenders = pseudo.filter(
        (selector) => !(isWhereWrapped(selector) && /\)::[a-z-]+$/.test(selector)),
      );
      expect(offenders).toEqual([]);
    });
  }
});
