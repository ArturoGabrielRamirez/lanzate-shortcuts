import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { STYLE_FILES, STYLES_DIR } from "../../scripts/constants/style-files";

// Reads the built `dist/styles.css`; skipped with a visible message when `dist/` is missing.
const stylesPath = fileURLToPath(new URL("../../dist/styles.css", import.meta.url));
const hasStyles = existsSync(stylesPath);

if (!hasStyles) {
  console.warn(
    "[dist test] dist/styles.css is missing: skipping tests/dist/styles-css-order. Run `bun run test:dist`.",
  );
}

describe.skipIf(!hasStyles)("dist/styles.css carries every STYLE_FILES entry, in order", () => {
  const built = hasStyles ? readFileSync(stylesPath, "utf8") : "";

  test("each source file appears whole in the built sheet", () => {
    expect(STYLE_FILES.length).toBeGreaterThan(0);
    for (const name of STYLE_FILES) {
      const source = readFileSync(join(STYLES_DIR, `${name}.css`), "utf8").trim();
      expect(built.includes(source)).toBe(true);
    }
  });

  test("the files appear in the order of STYLE_FILES", () => {
    const positions = STYLE_FILES.map((name) =>
      built.indexOf(readFileSync(join(STYLES_DIR, `${name}.css`), "utf8").trim()),
    );
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });
});
