import js from "@eslint/js";
import nextPlugin from "@next/eslint-plugin-next";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores([
    "**/node_modules/",
    "**/.next/",
    "**/dist/",
    "**/next-env.d.ts",
    ".claude/",
    "reference/",
    "output/",
    "videos/",
    ".superpowers/",
    "packages/scenes/kit/assets/vendor/",
  ]),
  js.configs.recommended,
  tseslint.configs.strict,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      // House rules from CLAUDE.md, enforced.
      "max-lines": ["error", { max: 200 }],
      "max-lines-per-function": [
        "error",
        { max: 50, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    extends: [
      nextPlugin.configs["core-web-vitals"],
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: { globals: { ...globals.browser } },
    settings: { next: { rootDir: "apps/web" } },
  },
  {
    // The 3D scene kit runs in the browser inside HyperFrames; plain JS, one shot per frame.
    files: ["packages/scenes/kit/**/*.js"],
    languageOptions: { globals: { ...globals.browser, gsap: "readonly" }, sourceType: "module" },
  },
  {
    files: ["**/*.test.{ts,tsx}"],
    // Tests index fixtures they just built; a wrong index fails the test anyway.
    rules: { "max-lines-per-function": "off", "@typescript-eslint/no-non-null-assertion": "off" },
  },
);
