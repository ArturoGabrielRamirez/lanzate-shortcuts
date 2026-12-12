import { fileURLToPath } from "node:url";

/**
 * The component rules, in the order they are concatenated into `dist/styles.css`. An explicit list on purpose:
 * a directory read would sort alphabetically and put `badge` before `hint`. A listed file that does not exist
 * throws. Each stage appends its own file here, in the same commit that adds the file.
 */
export const STYLE_FILES: readonly string[] = [
  "base",
  "hint",
  "badge",
  "with-shortcut",
  "tooltip",
  "bar",
  "toggle",
];

/** Folder with the hand-written rules. */
export const STYLES_DIR = fileURLToPath(new URL("../../src/styles/", import.meta.url));

/** Output of the styles build. */
export const STYLES_FILE = fileURLToPath(new URL("../../dist/styles.css", import.meta.url));

/** First line of `dist/styles.css`. */
export const STYLES_HEADER = "/* Generated from src/styles/*.css. Do not edit. */";
