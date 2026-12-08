/** Name of the custom Style Dictionary format registered by `buildTheme()`. */
export const THEME_FORMAT_NAME = "ls/css-variables";

/** Key under `$extensions` that holds the dark value of a token. */
export const EXTENSION_KEY = "lanzate-shortcuts";

/** Prefix of every generated custom property. */
export const VARIABLE_PREFIX = "--ls-";

/** First line of `dist/theme.css`. */
export const THEME_HEADER = "/* Generated from tokens/tokens.json. Do not edit. */";

/** Selectors that print the dark values. The same list is printed under each one, in this order after the media query. */
export const DARK_SELECTORS = [".dark", '[data-ls-color-scheme="dark"]'] as const;

/** Selector for the OS-following scheme. It only exists inside the dark media query. */
export const AUTO_SELECTOR = '[data-ls-color-scheme="auto"]';

/** Selector that restores the light values inside a dark section. */
export const LIGHT_SELECTOR = '[data-ls-color-scheme="light"]';

/** Selector of the default (light) block. */
export const ROOT_SELECTOR = ":root";

/** Keys allowed inside the `lanzate-shortcuts` extension. Any other key fails the build. */
export const KNOWN_EXTENSION_KEYS: readonly string[] = ["dark"];

/** Matches an unresolved `{path.to.token}` reference left in a value. */
export const REFERENCE_PATTERN = /\{[^{}]+\}/;
