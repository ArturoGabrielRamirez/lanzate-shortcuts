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
import { readThemeTokens } from "../helpers/theme-tokens";

// In process, like `styles-css.test.ts`: never reads `dist/`.
const source = readFileSync(join(STYLES_DIR, "tooltip.css"), "utf8");
const rules = readCssRules(source);
const frames = readKeyframes(source);

const rule = (selector: string, atRule?: string) =>
  rules.find(
    (candidate) =>
      candidate.selector === selector &&
      (atRule === undefined ? candidate.atRules.length === 0 : candidate.atRules.includes(atRule)),
  );
const content = (suffix = "", pseudo = "") => `:where(.ls-tooltip__content${suffix})${pseudo}`;
const NO_PREFERENCE = "@media (prefers-reduced-motion: no-preference)";
// Multi-line calc() values are collapsed to one line by the reader; this drops the padding inside the parentheses.
const squash = (line: string) => line.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
const declarationsOf = (selector: string, atRule?: string) =>
  (rule(selector, atRule)?.declarations ?? []).map(squash);
const stepsOf = (name: string) => frames.filter((frame) => frame.name === name);
const FADE_OUT_TRANSITION =
  "transition: opacity var(--ls-tooltip-fade-out-duration) ease-in, display var(--ls-tooltip-fade-out-duration) allow-discrete";
const EXIT_TRANSITION =
  "transition: opacity var(--ls-tooltip-exit-duration) ease-in, translate var(--ls-tooltip-exit-duration) ease-in, scale var(--ls-tooltip-exit-duration) ease-in, display var(--ls-tooltip-exit-duration) allow-discrete";

describe("tooltip.css registration", () => {
  test("tooltip comes after with-shortcut and before bar, and bar before toggle, and the built sheet follows that order", () => {
    const at = (name: string) => STYLE_FILES.indexOf(name);
    expect(at("tooltip")).toBeGreaterThan(at("with-shortcut"));
    expect(at("bar")).toBeGreaterThan(at("tooltip"));
    expect(at("toggle")).toBeGreaterThan(at("bar"));
    const css = buildStyles();
    expect(css.indexOf(":where(.ls-bar)")).toBeLessThan(css.indexOf(":where(.ls-toggle)"));
    expect(css.indexOf(":where(.ls-with-shortcut)")).toBeLessThan(
      css.indexOf(":where(.ls-tooltip)"),
    );
    expect(css.indexOf(":where(.ls-tooltip)")).toBeLessThan(css.indexOf(":where(.ls-bar)"));
    expect(css.lastIndexOf(":where(.ls-tooltip__content")).toBeLessThan(
      css.indexOf(":where(.ls-bar)"),
    );
  });

  test("every selector is :where-wrapped and there is no !important", () => {
    expect(rules.length).toBeGreaterThan(10);
    const offenders = rules.flatMap((r) =>
      splitSelectors(r.selector).filter((selector) => !isWhereWrapped(selector)),
    );
    expect(offenders).toEqual([]);
    expect(source).not.toContain("!important");
  });

  test("every var(--ls-*) used exists in buildTheme(), and all twenty-six tooltip variables are used", async () => {
    const theme = await buildTheme();
    const declared = new Set([...theme.matchAll(/(--ls-[\w-]+)\s*:/g)].map((match) => match[1]));
    const used = new Set(readVarNames(source));
    expect([...used].filter((name) => !declared.has(name))).toEqual([]);
    const tooltipVars = [...declared].filter((name) => name?.startsWith("--ls-tooltip-"));
    expect(tooltipVars).toHaveLength(26);
    for (const name of tooltipVars) expect(used.has(name as string)).toBe(true);
  });

  test("no literal color is hard-coded outside forced-colors", () => {
    const literal = /(#[0-9a-f]{3,8}\b|oklch\(|rgb\(|hsl\()/i;
    const offenders = rules
      .filter((r) => r.atRules.every((at) => !at.includes("forced-colors")))
      .flatMap((r) => r.declarations.filter((line) => literal.test(line)));
    expect(offenders).toEqual([]);
  });
});

describe("closed state and display", () => {
  test("the wrapper is the positioning box", () => {
    expect(rule(":where(.ls-tooltip)")?.declarations).toEqual([
      "position: relative",
      "display: inline-block",
    ]);
  });

  test("no rule sets display on the content except the [hidden] guard, and there is no display in the closed rule other than none", () => {
    const offenders = rules.filter(
      (r) =>
        r.selector.includes("ls-tooltip__content") &&
        !r.selector.includes("[hidden]") &&
        r.declarations.some((line) => /^display\s*:/.test(line)),
    );
    expect(offenders).toEqual([]);
    const guards = rules.filter(
      (r) =>
        r.selector === content("[hidden]") && r.declarations.some((l) => /^display\s*:/.test(l)),
    );
    expect(guards).toHaveLength(1);
    expect(guards[0]?.atRules).toEqual([]);
    expect(guards[0]?.declarations).toContain("display: none");
  });

  test("the closed rule fades out with display in the transition list, always with allow-discrete", () => {
    expect(rule(content("[hidden]"))?.declarations).toEqual([
      "display: none",
      "opacity: 0",
      FADE_OUT_TRANSITION,
    ]);
    const withDisplay = rules.flatMap((r) =>
      r.declarations.filter((line) => /^transition\s*:/.test(line) && /\bdisplay\b/.test(line)),
    );
    expect(withDisplay.length).toBeGreaterThanOrEqual(2);
    for (const line of withDisplay)
      expect(line).toMatch(/display var\(--ls-tooltip-[\w-]+\) allow-discrete/);
  });

  test("the open bubble has no transition and no @starting-style exists: the enter is a keyframe animation", () => {
    expect(rules.some((r) => r.atRules.includes("@starting-style"))).toBe(false);
    expect(source).not.toContain("@starting-style");
    const base = rule(content())?.declarations ?? [];
    expect(base.some((line) => /^transition/.test(line))).toBe(false);
    expect(base).toContain("opacity: 1");
    expect(base).toContain(
      "animation: ls-tooltip-fade-in var(--ls-tooltip-fade-in-duration) ease-out",
    );
  });
});

describe("layer and size", () => {
  test("z-index comes from the tooltip token, which is above the bar token", () => {
    expect(rule(content())?.declarations).toContain("z-index: var(--ls-tooltip-z)");
    const tokens = readThemeTokens("light");
    expect(Number(tokens.get("--ls-tooltip-z"))).toBe(150);
    expect(Number(tokens.get("--ls-tooltip-z"))).toBeGreaterThan(Number(tokens.get("--ls-bar-z")));
    expect(Number(readThemeTokens("dark").get("--ls-tooltip-z"))).toBeGreaterThan(
      Number(readThemeTokens("dark").get("--ls-bar-z")),
    );
  });

  test("the bubble is as wide as its text, capped, and wraps with pretty", () => {
    const declarations = rule(content())?.declarations ?? [];
    expect(declarations).toContain("inline-size: max-content");
    expect(declarations).toContain("--_tooltip-max: min(var(--ls-tooltip-max-inline-size), 90vw)");
    expect(declarations).toContain("max-inline-size: var(--_tooltip-max)");
    expect(declarations.join(";")).not.toMatch(/20rem/);
    expect(
      Number.parseFloat(readThemeTokens("light").get("--ls-tooltip-max-inline-size") ?? ""),
    ).toBe(20);
    expect(declarations).toContain("text-wrap: pretty");
  });

  test("padding, radius, font size and colors come from the tokens", () => {
    const declarations = rule(content())?.declarations ?? [];
    for (const line of [
      "padding: var(--ls-tooltip-padding-y) var(--ls-tooltip-padding-x)",
      "background: var(--ls-tooltip-bg)",
      "color: var(--ls-tooltip-fg)",
      "border-radius: var(--ls-tooltip-radius)",
      "font-size: var(--ls-tooltip-font-size)",
    ]) {
      expect(declarations).toContain(line);
    }
  });

  test("inside the bubble the keys use white on transparent with the translucent border", () => {
    const declarations = rule(content())?.declarations ?? [];
    for (const line of [
      "--ls-key-bg: transparent",
      "--ls-key-fg: var(--ls-tooltip-fg)",
      "--ls-key-border: var(--ls-tooltip-key-border)",
      "--ls-key-sep-color: var(--ls-tooltip-fg)",
    ]) {
      expect(declarations).toContain(line);
    }
  });
});

describe("placement, centering, bridge and arrow", () => {
  test("the bubble is centered by layout: equal negative inline insets, auto inline margins, fixed size (LTR and RTL)", () => {
    const declarations = rule(content())?.declarations ?? [];
    expect(declarations).toContain("inset-inline: calc(-1 * var(--_tooltip-max))");
    expect(declarations).toContain("margin-inline: auto");
    expect(declarations).toContain("inline-size: max-content");
    expect(declarations).toContain("position: absolute");
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "");
    // Logical properties only, so the same rule centers in LTR and RTL; no physical side and no transform.
    expect(declarations.some((line) => /^(left|right|translate|transform)\s*:/.test(line))).toBe(
      false,
    );
    expect(declarations.some((line) => /^inset-inline-(start|end)\s*:/.test(line))).toBe(false);
    expect(code).not.toMatch(/(?<![\w-])left\s*:/);
    expect(code).not.toMatch(/(?<![\w-])right\s*:/);
  });

  test("top and bottom anchor the bubble on the opposite edge with the offset, and set the direction", () => {
    expect(rule(content('[data-placement="top"]'))?.declarations).toEqual([
      "--_tooltip-dir: 1",
      "inset-block-end: calc(100% + var(--ls-tooltip-offset))",
    ]);
    expect(rule(content('[data-placement="bottom"]'))?.declarations).toEqual([
      "--_tooltip-dir: -1",
      "inset-block-start: calc(100% + var(--ls-tooltip-offset))",
    ]);
  });

  test("the hover bridge is exactly the offset tall, on the side facing the element", () => {
    expect(rule(content("", "::before"))?.declarations).toEqual([
      'content: ""',
      "position: absolute",
      "inset-inline: 0",
      "block-size: var(--ls-tooltip-offset)",
    ]);
    expect(rule(content('[data-placement="top"]', "::before"))?.declarations).toEqual([
      "inset-block-start: 100%",
    ]);
    expect(rule(content('[data-placement="bottom"]', "::before"))?.declarations).toEqual([
      "inset-block-end: 100%",
    ]);
  });

  test("the bridge has no background and does not paint (transparent hover area)", () => {
    const declarations = rule(content("", "::before"))?.declarations ?? [];
    expect(declarations.some((line) => /^(background|border|box-shadow)/.test(line))).toBe(false);
  });

  test("the arrow is a rotated square in the bubble color with a small radius", () => {
    expect(rule(content("", "::after"))?.declarations).toEqual([
      'content: ""',
      "position: absolute",
      "z-index: -1",
      "inset-inline: 0",
      "margin-inline: auto",
      "inline-size: var(--ls-tooltip-arrow-size)",
      "block-size: var(--ls-tooltip-arrow-size)",
      "background: var(--ls-tooltip-bg)",
      "border-radius: var(--ls-tooltip-arrow-radius)",
      "rotate: 45deg",
    ]);
  });

  test("the arrow is painted behind the label and the key caps (z-index -1 in the bubble's stacking context)", () => {
    // The bubble is positioned with a z-index, so it is a stacking context; the arrow's negative z-index keeps it above
    // the bubble background and below the content, so it never covers a key border.
    const bubble = rule(content("")) ?? { declarations: [] };
    expect(bubble.declarations).toContain("position: absolute");
    expect(bubble.declarations).toContain("z-index: var(--ls-tooltip-z)");
    expect(rule(content("", "::after"))?.declarations).toContain("z-index: -1");
  });

  test("the arrow center sits arrow-inset inside the edge facing the element, for top and bottom", () => {
    expect(declarationsOf(content('[data-placement="top"]', "::after"))).toEqual([
      "inset-block-end: 0",
      "translate: 0 calc(50% - var(--ls-tooltip-arrow-inset))",
    ]);
    expect(declarationsOf(content('[data-placement="bottom"]', "::after"))).toEqual([
      "inset-block-start: 0",
      "translate: 0 calc(-50% + var(--ls-tooltip-arrow-inset))",
    ]);
  });

  test("the arrow translate is vertical only and the arrow is not animated separately (it moves with the bubble)", () => {
    for (const side of ["top", "bottom"]) {
      const found = rules.filter(
        (r) => r.selector === content(`[data-placement="${side}"]`, "::after"),
      );
      expect(found).toHaveLength(1);
      expect(found[0]?.atRules).toEqual([]);
      expect(found[0]?.declarations.every((line) => !/(animation|transition)/.test(line))).toBe(
        true,
      );
    }
  });

  test("the label to hint gap is an inline margin from the gap token", () => {
    expect(rule(":where(.ls-tooltip__hint)")?.declarations).toContain(
      "margin-inline-start: var(--ls-tooltip-gap)",
    );
  });
});

describe("reduced motion and accessibility media", () => {
  test("outside no-preference the bubble only fades: no translate at all, no scale, no rotate, no transform", () => {
    const outside = rules.filter((r) => !r.atRules.includes(NO_PREFERENCE));
    const content_ = outside.filter((r) => r.selector.startsWith(":where(.ls-tooltip__content"));
    for (const r of content_) {
      if (r.selector.endsWith("::after")) continue;
      for (const line of r.declarations) {
        expect(line).not.toMatch(/^(scale|transform|transform-origin)\s*:/);
        expect(line).not.toMatch(/^translate\s*:/);
        if (/^rotate\s*:/.test(line)) expect(line).toMatch(/^rotate: 45deg$/);
      }
    }
    const closed = rule(content("[hidden]"))?.declarations.join(";") ?? "";
    expect(closed).not.toMatch(/translate|scale|rotate|transform/);
    expect(closed).toContain("opacity var(--ls-tooltip-fade-out-duration)");
  });

  test("outside no-preference the only keyframes is the fade, and it touches opacity alone", () => {
    const outside = frames.filter((frame) => !frame.atRules.includes(NO_PREFERENCE));
    expect(new Set(outside.map((frame) => frame.name))).toEqual(new Set(["ls-tooltip-fade-in"]));
    expect(outside).toHaveLength(1);
    expect(outside[0]?.step).toBe("from");
    expect(outside[0]?.declarations).toEqual(["opacity: 0"]);
    const fade = rule(content())?.declarations.join(";") ?? "";
    expect(fade).toContain("var(--ls-tooltip-fade-in-duration) ease-out");
    expect(fade).not.toContain("ls-tooltip-enter");
  });

  test("the enter keyframes exist only inside no-preference, with the five steps and the enter animation", () => {
    const enter = stepsOf("ls-tooltip-enter");
    expect(enter.map((frame) => frame.step)).toEqual(["0%", "45%", "70%", "100%"]);
    for (const frame of enter) expect(frame.atRules).toEqual([NO_PREFERENCE]);
    expect(frames.filter((f) => f.name === "ls-tooltip-enter" && f.atRules.length === 0)).toEqual(
      [],
    );
    expect(declarationsOf(content(), NO_PREFERENCE)).toEqual([
      "animation: ls-tooltip-enter var(--ls-tooltip-enter-duration) var(--ls-tooltip-enter-easing)",
    ]);
  });

  test("every enter step that sets translate is vertical only (zero horizontal part)", () => {
    const withTranslate = stepsOf("ls-tooltip-enter").filter((frame) =>
      frame.declarations.some((line) => line.startsWith("translate:")),
    );
    expect(withTranslate.map((frame) => frame.step)).toEqual(["0%", "45%", "100%"]);
    for (const frame of withTranslate) {
      const line = frame.declarations.map(squash).find((l) => l.startsWith("translate:"));
      expect(line).toMatch(/^translate: 0 /);
    }
  });

  test("the enter steps use the direction, travel, overshoot, scale and rotate tokens", () => {
    const step = (name: string) => stepsOf("ls-tooltip-enter").find((f) => f.step === name);
    expect(step("0%")?.declarations.map(squash)).toEqual([
      "opacity: 0",
      "translate: 0 calc(var(--_tooltip-dir) * var(--ls-tooltip-travel))",
      "scale: var(--ls-tooltip-enter-scale-from)",
      "rotate: 0deg",
    ]);
    expect(step("45%")?.declarations.map(squash)).toEqual([
      "opacity: 1",
      "translate: 0 calc(var(--_tooltip-dir) * -1 * var(--ls-tooltip-enter-overshoot) * var(--ls-tooltip-travel))",
      "scale: var(--ls-tooltip-enter-scale-peak)",
      "rotate: var(--ls-tooltip-enter-rotate-peak)",
    ]);
    expect(step("70%")?.declarations).toEqual([
      "scale: 1",
      "rotate: var(--ls-tooltip-enter-rotate-settle)",
    ]);
    expect(step("100%")?.declarations).toEqual([
      "opacity: 1",
      "translate: 0 0",
      "scale: 1",
      "rotate: 0deg",
    ]);
  });

  test("no translate in the file has a horizontal percentage (or any horizontal length): the first value is 0", () => {
    const lines = [
      ...rules.flatMap((r) => r.declarations),
      ...frames.flatMap((f) => f.declarations),
    ]
      .map(squash)
      .filter((line) => /^translate\s*:/.test(line));
    expect(lines.length).toBe(6);
    for (const line of lines) {
      expect(line).toMatch(/^translate: 0 /);
      expect(line).not.toMatch(/^translate:\s*-?\d*\.?\d+%/);
    }
    // Comments may mention the old technique, so only the code is searched.
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(code).not.toMatch(/translate(X)?\s*:\s*-?\d*\.?\d+%/);
    expect(code).not.toMatch(/translateX\(/);
  });

  test("the exit rules are inside no-preference: translate toward the element, scale, and the exit transition", () => {
    expect(declarationsOf(content("[hidden]"), NO_PREFERENCE)).toEqual([
      "translate: 0 calc(var(--_tooltip-dir) * var(--ls-tooltip-travel))",
      "scale: var(--ls-tooltip-exit-scale)",
      EXIT_TRANSITION,
    ]);
    expect(
      rules.filter((r) => r.selector === content("[hidden]") && r.atRules.length === 0),
    ).toHaveLength(1);
  });

  test("transform-origin is set only inside no-preference, on the element side beyond the offset", () => {
    const withOrigin = rules.filter((r) =>
      r.declarations.some((l) => /^transform-origin\s*:/.test(l)),
    );
    expect(withOrigin).toHaveLength(2);
    for (const r of withOrigin) expect(r.atRules).toEqual([NO_PREFERENCE]);
    expect(declarationsOf(content('[data-placement="top"]'), NO_PREFERENCE)).toEqual([
      "transform-origin: 50% calc(100% + var(--ls-tooltip-offset))",
    ]);
    expect(declarationsOf(content('[data-placement="bottom"]'), NO_PREFERENCE)).toEqual([
      "transform-origin: 50% calc(-1 * var(--ls-tooltip-offset))",
    ]);
  });

  test("every motion variable is read only inside no-preference, and the fades read the fade durations", () => {
    const motion = /--ls-tooltip-(enter|exit|travel)/;
    const offenders = rules.filter(
      (r) =>
        !r.atRules.includes(NO_PREFERENCE) &&
        !r.selector.endsWith("::after") &&
        r.declarations.some((line) => motion.test(line)),
    );
    expect(offenders).toEqual([]);
    expect(source).toContain("--ls-tooltip-fade-in-duration");
    expect(source).toContain("--ls-tooltip-fade-out-duration");
  });

  test("no @media (prefers-reduced-motion: reduce) block is needed and none removes the fade", () => {
    expect(rules.some((r) => r.atRules.some((at) => at.includes(": reduce")))).toBe(false);
    expect(frames.some((f) => f.atRules.some((at) => at.includes(": reduce")))).toBe(false);
  });

  test("forced-colors uses system colors and a visible border on the bubble and the arrow", () => {
    const forced = "@media (forced-colors: active)";
    expect(rule(content(), forced)?.declarations).toEqual([
      "background: Canvas",
      "color: CanvasText",
      "border: 1px solid ButtonBorder",
    ]);
    expect(rule(content("", "::after"), forced)?.declarations).toContain("background: Canvas");
    expect(rule(":where(.ls-tooltip__hint)", forced)?.declarations).toEqual(["color: CanvasText"]);
  });

  test("prefers-contrast: more adds a border", () => {
    expect(rule(content(), "@media (prefers-contrast: more)")?.declarations).toEqual([
      "border: 1px solid var(--ls-tooltip-fg)",
    ]);
  });
});
