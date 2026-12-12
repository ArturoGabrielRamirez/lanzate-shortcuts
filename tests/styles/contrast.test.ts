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
  {
    name: "bar heading, subtle tone, on bar",
    fg: "--ls-bar-label-fg",
    bg: "--ls-bar-bg",
    min: 4.5,
    // BRAND EXCEPTION (owner, 2026-12-08): the dimmed look is the default `tone="subtle"`. `tone="normal"` meets 4.5:1.
    exception: { light: 2.22, dark: 3.28 },
  },
  {
    name: "bar key caps, subtle tone, stacked, on bar",
    fg: "--ls-bar-key-fg",
    bg: "--ls-bar-bg",
    min: 4.5,
    // BRAND EXCEPTION (same decision): dimmed key caps in the stacked layout.
    exception: { light: 1.91, dark: 2.63 },
  },
  {
    name: "bar entry labels, subtle tone, stacked, on bar",
    fg: "--ls-color-muted",
    bg: "--ls-bar-bg",
    min: 4.5,
    opacity: "--ls-bar-label-opacity",
    // BRAND EXCEPTION (same decision): the muted color at the label opacity token (0.35).
    exception: { light: 1.56, dark: 1.88 },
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

function solid(tokens: Map<string, string>, name: string, over: Rgb, opacityToken?: string): Rgb {
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`Missing token ${name}`);
  const { rgb, alpha } = parseColor(value);
  const opacity = opacityToken === undefined ? 1 : Number(tokens.get(opacityToken));
  if (!Number.isFinite(opacity)) throw new Error(`Missing or non-numeric token ${opacityToken}`);
  return compositeOver(rgb, alpha * opacity, over);
}

describe.each<TokenScheme>(["light", "dark"])("contrast, %s scheme", (scheme) => {
  const tokens = readThemeTokens(scheme);
  const surface = solid(tokens, "--ls-color-surface", { r: 1, g: 1, b: 1 });

  test.each(PAIRS)("$name", ({ fg, bg, min, exception, opacity }) => {
    // The translucent backgrounds (the bar) are composited over the surface first: the worst case is the page itself.
    const background = solid(tokens, bg, surface);
    const foreground = solid(tokens, fg, background, opacity);
    const ratio = contrastRatio(foreground, background);
    expect(Number.isFinite(ratio)).toBe(true);
    if (exception !== undefined) expect(ratio).toBeCloseTo(exception[scheme], 2);
    else if (min !== null) expect(ratio).toBeGreaterThanOrEqual(min);
  });
});

// `tone="normal"` reassigns the dimmed variables to the full `--ls-color-muted` with opacity 1 (see `bar-css.test.ts`),
// so heading, key caps and stacked labels all draw `--ls-color-muted` on the composited bar. The generic row "muted text
// on bar" above asserts 4.5:1; this one pins the known values so a change to the muted color or the bar is noticed.
describe.each<TokenScheme>(["light", "dark"])("bar tone normal, %s scheme", (scheme) => {
  const tokens = readThemeTokens(scheme);
  const KNOWN: Record<TokenScheme, number> = { light: 4.6, dark: 7.19 };

  test("muted text on the composited bar meets 4.5:1 and matches the documented ratio", () => {
    const surface = solid(tokens, "--ls-color-surface", { r: 1, g: 1, b: 1 });
    const background = solid(tokens, "--ls-bar-bg", surface);
    const foreground = solid(tokens, "--ls-color-muted", background);
    const ratio = contrastRatio(foreground, background);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(ratio).toBeCloseTo(KNOWN[scheme], 2);
  });
});

// The destructive color of the cycle button in disabled mode (owner decision 2026-12-07) is a real pair, not an exception:
// it meets the 3:1 minimum for UI components. The row in PAIRS asserts the minimum; this one pins the known values.
describe.each<TokenScheme>(["light", "dark"])("cycle disabled color, %s scheme", (scheme) => {
  const tokens = readThemeTokens(scheme);
  const KNOWN: Record<TokenScheme, number> = { light: 4.24, dark: 5.54 };

  test("--ls-cycle-disabled-fg on the toggle tray matches the documented ratio and clears 3:1", () => {
    const surface = solid(tokens, "--ls-color-surface", { r: 1, g: 1, b: 1 });
    const background = solid(tokens, "--ls-toggle-bg", surface);
    const foreground = solid(tokens, "--ls-cycle-disabled-fg", background);
    const ratio = contrastRatio(foreground, background);
    expect(ratio).toBeGreaterThanOrEqual(3);
    expect(ratio).toBeCloseTo(KNOWN[scheme], 2);
  });
});
