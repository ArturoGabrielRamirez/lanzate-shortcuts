import type { HintMode } from "../../../../core/hint-mode/types/hint-mode";
import type { IconShape } from "../types/icon-shape";

/** Plain geometry drawn for this library on a 24 by 24 grid, so a 2px stroke looks as light as in the reference app. Dots are zero-length segments that the round linecap turns into points. */
const KEYBOARD_PATHS: readonly string[] = [
  // The body: a rounded rectangle.
  "M4 4H20A2 2 0 0 1 22 6V18A2 2 0 0 1 20 20H4A2 2 0 0 1 2 18V6A2 2 0 0 1 4 4Z",
  // A row of four key dots and a row of three, offset by half a key, on a 4 unit pitch.
  "M6 8H6.01M10 8H10.01M14 8H14.01M18 8H18.01",
  "M8 12H8.01M12 12H12.01M16 12H16.01",
  // The space bar.
  "M7 16H17",
];

/** An eye inside a scan frame: four rounded corners, a tall almond outline and a round pupil. */
const EYE_PATHS: readonly string[] = [
  "M3 7V5A2 2 0 0 1 5 3H7",
  "M17 3H19A2 2 0 0 1 21 5V7",
  "M21 17V19A2 2 0 0 1 19 21H17",
  "M7 21H5A2 2 0 0 1 3 19V17",
  "M5.5 12C7 8.5 9.2 7.2 12 7.2S17 8.5 18.5 12C17 15.5 14.8 16.8 12 16.8S7 15.5 5.5 12Z",
  "M12 11A1 1 0 1 0 12 13A1 1 0 1 0 12 11Z",
];

export const ICON_SHAPES: Readonly<Record<HintMode, IconShape>> = {
  bar: { paths: KEYBOARD_PATHS },
  inline: { paths: EYE_PATHS },
  // The keyboard with one diagonal stroke across it.
  disabled: { paths: [...KEYBOARD_PATHS, "M3 3L21 21"] },
};
