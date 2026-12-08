import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildStyles } from "../../scripts/build-styles";

// Reads the built `dist/styles.css`, so it runs for real under `bun run test:dist` (which builds first). Without
// `dist/` the suite is skipped with a visible message, so a plain `bun test` works on a fresh clone.
const root = (file: string) => fileURLToPath(new URL(`../../${file}`, import.meta.url));
const stylesPath = root("dist/styles.css");
const hasStyles = existsSync(stylesPath);
const npm = Bun.which("npm");

if (!hasStyles) {
  console.warn(
    "[dist test] dist/styles.css is missing: skipping tests/dist/styles-css. Run `bun run test:dist` to build and test it.",
  );
}
if (!npm) {
  console.warn("[dist test] npm was not found: skipping the pack check of styles.css.");
}

describe.skipIf(!hasStyles)("dist/styles.css", () => {
  test("is what buildStyles() produces", () => {
    expect(readFileSync(stylesPath, "utf8")).toBe(buildStyles());
  });

  test("package.json exports ./styles.css as a plain string", () => {
    const pkg = JSON.parse(readFileSync(root("package.json"), "utf8")) as {
      exports: Record<string, unknown>;
    };
    expect(pkg.exports["./styles.css"]).toBe("./dist/styles.css");
  });
});

describe.skipIf(!hasStyles || !npm)("pack output", () => {
  test("styles.css and theme.css are in the tarball", () => {
    const result = Bun.spawnSync(
      [npm ?? "npm", "pack", "--dry-run", "--json", "--ignore-scripts"],
      { cwd: root(".") },
    );
    expect(result.exitCode).toBe(0);
    const [report] = JSON.parse(result.stdout.toString()) as { files: { path: string }[] }[];
    const paths = (report?.files ?? []).map((file) => file.path);
    expect(paths).toContain("dist/styles.css");
    expect(paths).toContain("dist/theme.css");
  });
});
