import { OKLCH } from "./constants/oklch-pattern";
import type { ParsedColor, Rgb } from "./types/rgb";

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const encode = (linear: number) => {
  const value = clamp01(linear);
  return value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055;
};

const decode = (channel: number) =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

/** Converts oklch (lightness 0..1, chroma, hue in degrees) to sRGB, clipping to the gamut. */
export function oklchToRgb(lightness: number, chroma: number, hue: number): Rgb {
  const radians = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(radians);
  const b = chroma * Math.sin(radians);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: encode(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: encode(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: encode(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
}

/** Parses `oklch(L C H / A)` (L as a number or a percentage, alpha as a number or a percentage) or `transparent`. */
export function parseColor(value: string): ParsedColor {
  const text = value.trim();
  if (text === "transparent") return { rgb: { r: 0, g: 0, b: 0 }, alpha: 0 };
  const match = OKLCH.exec(text);
  if (!match) throw new Error(`Not an oklch color: ${value}`);
  const [, lightness = "", lightnessPercent, chroma = "", hue = "", alpha, alphaPercent] = match;
  const l = lightnessPercent ? Number(lightness) / 100 : Number(lightness);
  const a = alpha === undefined ? 1 : alphaPercent ? Number(alpha) / 100 : Number(alpha);
  return { rgb: oklchToRgb(l, Number(chroma), Number(hue)), alpha: a };
}

/** Puts `fg` with `alpha` over an opaque `bg`, channel by channel in sRGB (how browsers blend). */
export function compositeOver(fg: Rgb, alpha: number, bg: Rgb): Rgb {
  const mix = (top: number, bottom: number) => top * alpha + bottom * (1 - alpha);
  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b) };
}

/** WCAG 2.x relative luminance. */
export function relativeLuminance(color: Rgb): number {
  return 0.2126 * decode(color.r) + 0.7152 * decode(color.g) + 0.0722 * decode(color.b);
}

/** WCAG 2.x contrast ratio between two opaque colors (1 to 21). */
export function contrastRatio(first: Rgb, second: Rgb): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
