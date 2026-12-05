import { WARNING_PREFIX } from "./constants/warning-prefix";
import type { ShortcutWarning } from "./types/shortcut-warning";
import type { Warner } from "./types/warner";
import type { WarnerOptions } from "./types/warner-options";

// Module-local on purpose: the package compiles with `"types": []`, and the declaration stays out of the `.d.ts`.
declare const process: { env: { NODE_ENV?: string } };

/**
 * True unless NODE_ENV is "production". The expression is the literal `process.env.NODE_ENV` so consumer bundlers
 * (Vite, webpack, Next, esbuild) replace it at build time and drop the warning branches in production. Do not
 * rewrite it with optional chaining: bundlers match the exact member expression.
 */
export function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false; // no `process` at all (browser without a bundler replacement): stay silent
  }
}

function defaultOnWarning(warning: ShortcutWarning): void {
  globalThis.console?.warn(`${WARNING_PREFIX} ${warning.message}`);
}

/** Creates the warning sink of one registry: on/off by `warnings`, output through `onWarning`, optional dedupe. */
export function createWarner(options: WarnerOptions = {}): Warner {
  const mode = options.warnings ?? "auto";
  const output = options.onWarning ?? defaultOnWarning;
  const reported = new Set<string>();

  function isEnabled(): boolean {
    return mode === "auto" ? isDevelopment() : mode;
  }

  // A throwing warning handler must never break registration or dispatch: swallow it.
  function emit(warning: ShortcutWarning): void {
    try {
      output(warning);
    } catch {
      // intentionally ignored
    }
  }

  function warnOnce(key: string, warning: ShortcutWarning): void {
    if (!isEnabled() || reported.has(key)) return;
    reported.add(key);
    emit(warning);
  }

  return { warnOnce };
}
