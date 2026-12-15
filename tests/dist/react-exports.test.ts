import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PRIVATE_EXPORTS, PUBLIC_COMPONENTS } from "../helpers/constants/visual-component-names";

// Reads the built react bundles, so it runs for real under `bun run test:dist`. No DOM: importing the bundles must be
// safe in plain Node. Without `dist/` the suite is skipped with a visible message.
const distPath = (file: string) => fileURLToPath(new URL(`../../dist/${file}`, import.meta.url));
const hasDist = existsSync(distPath("react/index.js")) && existsSync(distPath("react/index.cjs"));
const require = createRequire(import.meta.url);

if (!hasDist) {
  console.warn(
    "[dist test] dist/react is missing: skipping tests/dist/react-exports. Run `bun run test:dist`.",
  );
}

describe.skipIf(!hasDist)("react bundles: components and private pieces", () => {
  const bundles = async () => ({
    esm: (await import(pathToFileURL(distPath("react/index.js")).href)) as Record<string, unknown>,
    cjs: require(distPath("react/index.cjs")) as Record<string, unknown>,
  });

  test.each(PUBLIC_COMPONENTS)("%s is exported by the ESM and the CJS bundle", async (name) => {
    const { esm, cjs } = await bundles();
    for (const bundle of [esm, cjs]) {
      expect(bundle[name]).toBeDefined();
      expect(["function", "object"]).toContain(typeof bundle[name]);
    }
  });

  test.each(PRIVATE_EXPORTS)("%s is not exported by either bundle", async (name) => {
    const { esm, cjs } = await bundles();
    expect(name in esm).toBe(false);
    expect(name in cjs).toBe(false);
  });

  test("both bundles expose the same set of runtime names", async () => {
    const { esm, cjs } = await bundles();
    const names = (bundle: Record<string, unknown>) =>
      Object.keys(bundle)
        .filter((key) => key !== "default" && key !== "__esModule")
        .sort();
    expect(names(cjs)).toEqual(names(esm));
  });
});
