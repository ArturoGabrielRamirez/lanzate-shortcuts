import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  { ignores: ["dist", "node_modules", "design/**"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    // AGENTS.md: functions, never classes.
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "ClassDeclaration, ClassExpression",
          message: "Use functions, not classes (see AGENTS.md).",
        },
      ],
    },
  },
  {
    // The core is framework-agnostic: it must never import React.
    files: ["src/core/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "react",
                "react/*",
                "react-*",
                "@testing-library/react",
                "@types/react",
                "**/react",
                "**/react/*",
              ],
              message: "src/core must not import React. Put React code in src/react.",
            },
            {
              group: ["next", "next/*", "next-intl", "next-intl/*"],
              message: "The library must not depend on Next or next-intl (see AGENTS.md).",
            },
          ],
        },
      ],
    },
  },
);
