import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildTheme } from "../../scripts/build-tokens";

// Reads the built `dist/theme.css`, so it runs for real under `bun run test:dist` (which builds first). Without
// `dist/` the suite is skipped with a visible message, so a plain `bun test` works on a fresh clone.
const root = (file: string) => fileURLToPath(new URL(`../../${file}`, import.meta.url));
const themePath = root("dist/theme.css");
const hasTheme = existsSync(themePath);
const npm = Bun.which("npm");

if (!hasTheme) {
  console.warn(
    "[dist test] dist/theme.css is missing: skipping tests/dist/theme-css. Run `bun run test:dist` to build and test it.",
  );
}
if (!npm) {
  console.warn("[dist test] npm was not found: skipping the pack check of theme.css.");
}

describe.skipIf(!hasTheme)("dist/theme.css", () => {
  test("is what buildTheme() produces", async () => {
    expect(readFileSync(themePath, "utf8")).toBe(await buildTheme());
  });

  test("package.json exports ./theme.css as a plain string", () => {
    const pkg = JSON.parse(readFileSync(root("package.json"), "utf8")) as {
      exports: Record<string, unknown>;
    };
    expect(pkg.exports["./theme.css"]).toBe("./dist/theme.css");
  });
});

describe.skipIf(!hasTheme || !npm)("pack output", () => {
  test("theme.css is in the tarball", () => {
    const result = Bun.spawnSync(
      [npm ?? "npm", "pack", "--dry-run", "--json", "--ignore-scripts"],
      {
        cwd: root("."),
      },
    );
    expect(result.exitCode).toBe(0);
    const [report] = JSON.parse(result.stdout.toString()) as { files: { path: string }[] }[];
    const paths = (report?.files ?? []).map((file) => file.path);
    expect(paths).toContain("dist/theme.css");
  });
});
