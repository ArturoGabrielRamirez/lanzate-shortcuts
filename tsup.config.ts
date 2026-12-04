import { defineConfig, type Options } from "tsup";

const shared: Options = {
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  target: "es2022",
};

export default defineConfig([
  {
    ...shared,
    entry: { "core/index": "src/core/index.ts" },
  },
  {
    ...shared,
    entry: { "react/index": "src/react/index.ts" },
    external: ["react", "react-dom", "react/jsx-runtime"],
    // The adapter uses hooks, so it must be treated as a client module by RSC frameworks.
    banner: { js: '"use client";' },
  },
]);
