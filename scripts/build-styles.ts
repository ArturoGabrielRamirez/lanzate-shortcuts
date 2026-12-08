import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { STYLE_FILES, STYLES_DIR, STYLES_FILE, STYLES_HEADER } from "./constants/style-files";

/**
 * Concatenates the component rules of `src/styles/` into the text of `styles.css`, in the order of `STYLE_FILES`.
 * It never lists the directory, and a listed file that is missing throws (a typo fails the build).
 */
export function buildStyles(): string {
  const sections = STYLE_FILES.map((name) => {
    const path = join(STYLES_DIR, `${name}.css`);
    try {
      return readFileSync(path, "utf8").trim();
    } catch (error) {
      throw new Error(
        `Style file "${name}.css" listed in STYLE_FILES could not be read (${path})`,
        { cause: error },
      );
    }
  });
  return `${STYLES_HEADER}\n${sections.join("\n\n")}\n`;
}

/** Builds the styles and writes them to `dist/styles.css`. */
export function writeStyles(): void {
  mkdirSync(dirname(STYLES_FILE), { recursive: true });
  writeFileSync(STYLES_FILE, buildStyles());
}

if (import.meta.main) {
  writeStyles();
}
