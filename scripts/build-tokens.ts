import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import StyleDictionary from "style-dictionary";
import { THEME_FILE, TOKENS_FILE } from "./constants/theme-files";
import { THEME_FORMAT_NAME } from "./constants/theme-format";
import { formatTheme } from "./format-theme";

/**
 * Compiles `tokens/tokens.json` into the text of `theme.css` with Style Dictionary 5. No value transforms run, so
 * `oklch(...)` values and CSS strings come out exactly as written. A Style Dictionary warning fails the build.
 */
export async function buildTheme(): Promise<string> {
  StyleDictionary.registerFormat({
    name: THEME_FORMAT_NAME,
    format: ({ dictionary }) => formatTheme(dictionary.allTokens),
  });
  const dictionary = new StyleDictionary({
    usesDtcg: true,
    source: [TOKENS_FILE],
    log: { warnings: "error", verbosity: "silent" },
    platforms: {
      css: {
        // Only a name transform, so the collision check sees unique names. No value transform runs.
        transforms: ["name/kebab"],
        files: [{ destination: "theme.css", format: THEME_FORMAT_NAME }],
      },
    },
  });
  const [file] = await dictionary.formatPlatform("css");
  if (file === undefined || typeof file.output !== "string") {
    throw new Error("Style Dictionary produced no theme.css output");
  }
  return file.output;
}

/** Builds the theme and writes it to `dist/theme.css`. */
export async function writeTheme(): Promise<void> {
  const css = await buildTheme();
  mkdirSync(dirname(THEME_FILE), { recursive: true });
  writeFileSync(THEME_FILE, css);
}

if (import.meta.main) {
  await writeTheme();
}
