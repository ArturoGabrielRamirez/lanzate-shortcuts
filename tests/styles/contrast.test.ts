import { describe, expect, test } from "bun:test";
import { compositeOver, contrastRatio, parseColor } from "../helpers/oklch";
import { readThemeTokens } from "../helpers/theme-tokens";
import type { Pair } from "../helpers/types/pair";
import type { Rgb } from "../helpers/types/rgb";
import type { TokenScheme } from "../helpers/types/token-scheme";

const PAIRS: readonly Pair[] = [
  { name: "key text on key cap", fg: "--ls-key-fg", bg: "--ls-key-bg", min: 4.5 },
  { name: "key text on surface (outline)", fg: "--ls-key-fg", bg: "--ls-color-surface", min: 4.5 },
  { name: "bar text on bar", fg: "--ls-bar-fg", bg: "--ls-bar-bg", min: 4.5 },
  { name: "muted text on bar", fg: "--ls-color-muted", bg: "--ls-bar-bg", min: 4.5 },
  {
    name: "active toggle text on active toggle",
    fg: "--ls-toggle-active-fg",
    bg: "--ls-toggle-active-bg",
    min: 4.5,
    // BRAND EXCEPTION: white text on the coral accent, as in the owner's app. The owner chose brand fidelity over
    // 4.5:1 (2026-12-07). The value is overridable through `--ls-toggle-active-fg`.
    exception: { light: 3.11, dark: 2.88 },
  },
  {
    name: "tooltip text on tooltip",
    fg: "--ls-tooltip-fg",
    bg: "--ls-tooltip-bg",
    min: 4.5,
    // BRAND EXCEPTION: white text on the coral accent, as in the owner's app tooltip (decided 2026-12-07, spec 7).
    // The value is overridable through `--ls-tooltip-fg` and `--ls-tooltip-bg`.
    exception: { light: 3.11, dark: 2.88 },
  },
  { name: "muted text on toggle tray", fg: "--ls-color-muted", bg: "--ls-toggle-bg", min: 4.5 },
  { name: "text on toggle tray (select)", fg: "--ls-color-text", bg: "--ls-toggle-bg", min: 4.5 },
  {
    name: "cycle disabled color on toggle tray",
    fg: "--ls-cycle-disabled-fg",
    bg: "--ls-toggle-bg",
    min: 3,
  },
  { name: "focus ring on surface", fg: "--ls-color-focus", bg: "--ls-color-surface", min: 3 },
  {
    name: "key border on surface (decorative)",
    fg: "--ls-key-border",
    bg: "--ls-color-surface",
    min: null,
  },
  {
    name: "bar border on surface (decorative)",
    fg: "--ls-bar-border",
    bg: "--ls-color-surface",
    min: null,
  },
  {
    name: "tray border on surface (decorative)",
    fg: "--ls-color-border",
    bg: "--ls-color-surface",
    min: null,
  },
];

function solid(tokens: Map<string, string>, name: string, over: Rgb): Rgb {
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`Missing token ${name}`);
  const { rgb, alpha } = parseColor(value);
  return compositeOver(rgb, alpha, over);
}

describe.each<TokenScheme>(["light", "dark"])("contrast, %s scheme", (scheme) => {
  const tokens = readThemeTokens(scheme);
  const surface = solid(tokens, "--ls-color-surface", { r: 1, g: 1, b: 1 });

  test.each(PAIRS)("$name", ({ fg, bg, min, exception }) => {
    // The translucent backgrounds (the bar) are composited over the surface first: the worst case is the page itself.
    const background = solid(tokens, bg, surface);
    const foreground = solid(tokens, fg, background);
    const ratio = contrastRatio(foreground, background);
    expect(Number.isFinite(ratio)).toBe(true);
    if (exception !== undefined) expect(ratio).toBeCloseTo(exception[scheme], 2);
    else if (min !== null) expect(ratio).toBeGreaterThanOrEqual(min);
  });
});
