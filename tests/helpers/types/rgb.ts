/** An sRGB color, each channel in 0..1 (gamma encoded, as a browser blends it). */
export interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

/** A parsed CSS color: the sRGB channels plus its alpha (0..1). */
export interface ParsedColor {
  readonly rgb: Rgb;
  readonly alpha: number;
}
