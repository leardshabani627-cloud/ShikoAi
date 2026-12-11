import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  // The web app's "@/…" imports (see apps/web/tsconfig.json).
  resolve: { alias: { "@": path.join(root, "apps/web/src") } },
  test: {
    include: ["packages/*/src/**/*.test.ts", "apps/*/src/**/*.test.{ts,tsx}"],
    passWithNoTests: true,
  },
});
