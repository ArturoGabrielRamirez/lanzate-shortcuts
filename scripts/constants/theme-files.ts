import { fileURLToPath } from "node:url";

/** Source of the theme: the token file. */
export const TOKENS_FILE = fileURLToPath(new URL("../../tokens/tokens.json", import.meta.url));

/** Output of the theme build. */
export const THEME_FILE = fileURLToPath(new URL("../../dist/theme.css", import.meta.url));
