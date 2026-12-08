import { readFileSync } from "node:fs";
import { TOKENS_FILE } from "./constants/tokens-file";
import type { TokenScheme } from "./types/token-scheme";

function walk(
  node: unknown,
  path: readonly string[],
  scheme: TokenScheme,
  out: Map<string, string>,
) {
  if (typeof node !== "object" || node === null) return;
  const record = node as Record<string, unknown>;
  if ("$value" in record) {
    const extensions = record["$extensions"] as
      Record<string, { dark?: string } | undefined> | undefined;
    const dark = extensions?.["lanzate-shortcuts"]?.dark;
    out.set(
      `--ls-${path.join("-")}`,
      String(scheme === "dark" && dark !== undefined ? dark : record["$value"]),
    );
    return;
  }
  for (const [key, child] of Object.entries(record)) {
    if (!key.startsWith("$")) walk(child, [...path, key], scheme, out);
  }
}

/** Reads `tokens/tokens.json` and returns every variable (`--ls-*`) with its value for the scheme. */
export function readThemeTokens(scheme: TokenScheme): Map<string, string> {
  const out = new Map<string, string>();
  walk(JSON.parse(readFileSync(TOKENS_FILE, "utf8")), [], scheme, out);
  return out;
}
