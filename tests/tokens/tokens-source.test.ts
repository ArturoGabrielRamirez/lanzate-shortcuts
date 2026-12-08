import { beforeAll, describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { TransformedToken } from "style-dictionary/types";
import { buildTheme } from "../../scripts/build-tokens";
import { formatTheme } from "../../scripts/format-theme";
import { TOKENS_FILE } from "../helpers/constants/tokens-file";
import { readThemeTokens } from "../helpers/theme-tokens";

const VARIANT_A = fileURLToPath(
  new URL("../../design/style-comparison/variants/a-industrial.css", import.meta.url),
);

type Leaf = { name: string; value: unknown; extensions: unknown };

function collect(node: unknown, path: readonly string[], out: Leaf[]): void {
  if (typeof node !== "object" || node === null) return;
  const record = node as Record<string, unknown>;
  if ("$value" in record) {
    out.push({
      name: `--ls-${path.join("-")}`,
      value: record["$value"],
      extensions: record["$extensions"],
    });
    return;
  }
  for (const [key, child] of Object.entries(record)) {
    if (!key.startsWith("$")) collect(child, [...path, key], out);
  }
}

const leaves: Leaf[] = [];
collect(JSON.parse(readFileSync(TOKENS_FILE, "utf8")), [], leaves);

function token(name: string, value: string, dark?: string): TransformedToken {
  return {
    path: name.split("-"),
    $value: value,
    ...(dark === undefined ? {} : { $extensions: { "lanzate-shortcuts": { dark } } }),
  } as unknown as TransformedToken;
}

describe("tokens.json source rules", () => {
  test("has tokens", () => {
    expect(leaves.length).toBeGreaterThan(50);
  });

  test("every value is a non-empty literal (string or number) with no {reference}", () => {
    for (const leaf of leaves) {
      expect(["string", "number"]).toContain(typeof leaf.value);
      const text = String(leaf.value);
      expect(text.trim()).not.toBe("");
      expect(text).not.toMatch(/\{[^}]*\}/);
    }
  });

  test("the only extension is lanzate-shortcuts.dark, and it is a literal string", () => {
    for (const leaf of leaves) {
      if (leaf.extensions === undefined) continue;
      const extensions = leaf.extensions as Record<string, Record<string, unknown>>;
      expect(Object.keys(extensions)).toEqual(["lanzate-shortcuts"]);
      expect(Object.keys(extensions["lanzate-shortcuts"] ?? {})).toEqual(["dark"]);
      const dark = extensions["lanzate-shortcuts"]?.["dark"];
      expect(typeof dark).toBe("string");
      expect((dark as string).trim()).not.toBe("");
      expect(dark as string).not.toMatch(/\{[^}]*\}/);
    }
  });

  test("generated variable names are unique", () => {
    const names = leaves.map((leaf) => leaf.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("no token value is lost between tokens.json and theme.css", () => {
  let css = "";
  beforeAll(async () => {
    css = await buildTheme();
  });

  const declarationsOf = (selector: string): Map<string, string> => {
    const start = css.indexOf(`\n${selector} {`);
    const end = css.indexOf("\n}", start);
    const out = new Map<string, string>();
    for (const line of css.slice(start, end).split("\n")) {
      const match = /^\s+(--ls-[a-z0-9-]+): (.*);$/.exec(line);
      if (match) out.set(match[1] ?? "", match[2] ?? "");
    }
    return out;
  };

  test(":root has exactly the tokens, with the light values", () => {
    const root = declarationsOf(":root");
    const light = readThemeTokens("light");
    expect([...root.keys()].sort()).toEqual([...light.keys()].sort());
    for (const [name, value] of light) expect(root.get(name)).toBe(value);
  });

  test(".dark has exactly the tokens that declare a dark value, with those values", () => {
    const themed = leaves.filter((leaf) => leaf.extensions !== undefined);
    expect(themed.length).toBeGreaterThan(10);
    const dark = declarationsOf(".dark");
    const expected = readThemeTokens("dark");
    expect([...dark.keys()].sort()).toEqual(themed.map((leaf) => leaf.name).sort());
    for (const [name, value] of dark) expect(value).toBe(expected.get(name) ?? "");
  });

  test("the light attribute block has exactly the themed tokens, with the light values", () => {
    const themed = leaves.filter((leaf) => leaf.extensions !== undefined);
    const lightBlock = declarationsOf('[data-ls-color-scheme="light"]');
    const light = readThemeTokens("light");
    expect([...lightBlock.keys()].sort()).toEqual(themed.map((leaf) => leaf.name).sort());
    for (const [name, value] of lightBlock) expect(value).toBe(light.get(name) ?? "");
  });
});

describe("formatTheme with synthetic tokens", () => {
  test("a token without a dark value appears in :root only", () => {
    const css = formatTheme([token("a-plain", "1px"), token("a-themed", "red", "blue")]);
    expect(css.match(/--ls-a-plain/g)).toHaveLength(1);
    expect(css.match(/--ls-a-themed: blue;/g)).toHaveLength(3);
    expect(css.match(/--ls-a-themed: red;/g)).toHaveLength(2);
  });

  test("values are printed verbatim, with no transformation", () => {
    const css = formatTheme([
      token("a-c", "oklch(95.162% 0.0244 83.39 / 70%)", "oklch(1 0 0 / 10%)"),
    ]);
    expect(css).toContain("--ls-a-c: oklch(95.162% 0.0244 83.39 / 70%);");
    expect(css).toContain("--ls-a-c: oklch(1 0 0 / 10%);");
  });

  test("with no tokens, still prints the five blocks with color-scheme", () => {
    const css = formatTheme([]);
    expect(css.match(/color-scheme: (light|dark);/g)).toHaveLength(5);
  });
});

describe("variant A (design/style-comparison) against tokens.json", () => {
  const present = existsSync(VARIANT_A);
  if (!present) console.log("[tokens test] variant A file is missing: skipping variant A checks.");
  const run = present ? test : test.skip;

  run("every --ls-* declared or used in variant A exists in tokens.json", () => {
    const source = readFileSync(VARIANT_A, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const names = new Set(source.match(/--ls-[a-z0-9-]+/g) ?? []);
    expect(names.size).toBeGreaterThan(40);
    const known = readThemeTokens("light");
    const missing = [...names].filter((name) => !known.has(name));
    expect(missing).toEqual([]);
  });
});
