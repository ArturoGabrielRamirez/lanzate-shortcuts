import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cleanupDom, setupDom } from "../dom";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import type * as Core from "../../src/core";
import type * as ReactEntry from "../../src/react";
import { keydown } from "../helpers/keydown";
import { resetListenerState } from "../helpers/listener-state";
import { spyKeydown } from "../helpers/spy-keydown";

// Reads the built bundles in `dist/`, so it is run by `bun run test:dist` (which builds first). When `dist/` is
// missing the suite is skipped with a visible message instead of failing, so plain `bun test` works in a fresh clone.
const distPath = (file: string) => fileURLToPath(new URL(`../../dist/${file}`, import.meta.url));
const ENTRIES = ["core/index.js", "core/index.cjs", "react/index.js", "react/index.cjs"];
const hasDist = ENTRIES.every((file) => existsSync(distPath(file)));

if (!hasDist) {
  console.warn(
    "[dist test] dist/ is missing: skipping tests/dist. Run `bun run test:dist` to build and test it.",
  );
}

type CoreApi = typeof Core;
type ReactApi = typeof ReactEntry;

const noop = () => {};
const require = createRequire(import.meta.url);
let coreEsm: CoreApi;
let coreCjs: CoreApi;
let reactEsm: ReactApi;
let reactCjs: ReactApi;

/** The registry `useShortcutRegistry()` returns with no provider, rendered through the given bundle. */
function registryFrom(react: ReactApi): Core.ShortcutRegistry {
  let seen: Core.ShortcutRegistry | undefined;
  const Probe = () => {
    seen = react.useShortcutRegistry();
    return null;
  };
  renderToString(createElement(Probe));
  if (seen === undefined) throw new Error("the probe did not render");
  return seen;
}

const makeFrom = (core: CoreApi) =>
  core.createShortcutRegistry({ platform: "other", warnings: false });

describe.skipIf(!hasDist)("dist bundles share one core", () => {
  beforeAll(async () => {
    setupDom();
    coreEsm = (await import(pathToFileURL(distPath("core/index.js")).href)) as CoreApi;
    reactEsm = (await import(pathToFileURL(distPath("react/index.js")).href)) as ReactApi;
    coreCjs = require(distPath("core/index.cjs")) as CoreApi;
    reactCjs = require(distPath("react/index.cjs")) as ReactApi;
  });
  afterAll(cleanupDom);
  beforeEach(resetListenerState);
  afterEach(resetListenerState);

  test("the four entries load and expose the public API", () => {
    for (const core of [coreEsm, coreCjs]) {
      expect(typeof core.createShortcutRegistry).toBe("function");
      expect(typeof core.getDefaultShortcutRegistry).toBe("function");
    }
    for (const react of [reactEsm, reactCjs]) {
      expect(typeof react.ShortcutProvider).toBe("function");
      expect(typeof react.useShortcutRegistry).toBe("function");
    }
  });

  test("the default registry is the same object in core ESM, core CJS, react ESM and react CJS", () => {
    const fromCoreEsm = coreEsm.getDefaultShortcutRegistry();
    expect(coreCjs.getDefaultShortcutRegistry()).toBe(fromCoreEsm);
    expect(registryFrom(reactEsm)).toBe(fromCoreEsm);
    expect(registryFrom(reactCjs)).toBe(fromCoreEsm);
  });

  test("a provider from each react bundle hands its registry to the hook of that bundle", () => {
    for (const react of [reactEsm, reactCjs]) {
      const registry = makeFrom(coreEsm);
      let seen: Core.ShortcutRegistry | undefined;
      const Probe = () => {
        seen = react.useShortcutRegistry();
        return null;
      };
      renderToString(
        createElement(react.ShortcutProvider, { registry, children: createElement(Probe) }),
      );
      expect(seen).toBe(registry);
    }
  });

  test("registries from every entry attach exactly one keydown listener and every handler fires", () => {
    const spy = spyKeydown(document);
    const calls: string[] = [];
    const handles = [
      makeFrom(coreEsm).register("a", () => calls.push("core-esm")),
      makeFrom(coreCjs).register("b", () => calls.push("core-cjs")),
      registryFrom(reactEsm).register("c", () => calls.push("react-esm")),
      registryFrom(reactCjs).register("d", () => calls.push("react-cjs")),
    ];
    expect(spy.adds()).toBe(1);
    for (const key of ["a", "b", "c", "d"]) keydown({ key });
    expect(calls).toEqual(["core-esm", "core-cjs", "react-esm", "react-cjs"]);
    expect(spy.adds()).toBe(1);
    expect(spy.removes()).toBe(0);
    spy.restore();
    for (const handle of handles) handle.unregister();
  });

  test("the last unregister removes the listener once, and not before", () => {
    const handles = [
      makeFrom(coreEsm).register("a", noop),
      makeFrom(coreCjs).register("b", noop),
      registryFrom(reactEsm).register("c", noop),
      registryFrom(reactCjs).register("d", noop),
    ];
    const spy = spyKeydown(document);
    const last = handles.pop();
    for (const handle of handles) handle.unregister();
    expect(spy.removes()).toBe(0);
    last?.unregister();
    expect(spy.removes()).toBe(1);
    expect(spy.adds()).toBe(0);
    spy.restore();
  });

  test("the core lists a shortcut registered through the react bundle's default registry", () => {
    const handle = registryFrom(reactEsm).register("k", noop, { label: "Demo" });
    expect(coreCjs.getDefaultShortcutRegistry().getShortcuts()).toHaveLength(1);
    handle.unregister();
    expect(coreEsm.getDefaultShortcutRegistry().getShortcuts()).toHaveLength(0);
  });

  test('only the react bundles start with "use client"', () => {
    const startsWithDirective = (file: string) =>
      /^\s*["']use client["']/.test(readFileSync(distPath(file), "utf8"));
    const scripts = (dir: string) =>
      readdirSync(distPath(dir)).filter((name) => /\.(js|cjs)$/.test(name));
    const reactFiles = scripts("react");
    const coreFiles = scripts("core");
    expect(reactFiles.length).toBeGreaterThan(0);
    expect(coreFiles.length).toBeGreaterThan(0);
    for (const name of reactFiles) expect(startsWithDirective(`react/${name}`)).toBe(true);
    for (const name of coreFiles) expect(startsWithDirective(`core/${name}`)).toBe(false);
  });
});
