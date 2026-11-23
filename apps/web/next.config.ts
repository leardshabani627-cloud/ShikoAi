import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";
import path from "node:path";

// One .env for the whole monorepo: load it from the repo root.
// Next runs with the app folder (apps/web) as the working directory.
const repoRoot = path.resolve(process.cwd(), "../..");
loadEnvConfig(repoRoot);

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source, so Next compiles them.
  transpilePackages: [
    "@shikoai/core",
    "@shikoai/copywriter",
    "@shikoai/pipeline",
    "@shikoai/renderer",
    "@shikoai/scenes",
    "@shikoai/scraper",
  ],
  turbopack: { root: repoRoot },
};

export default nextConfig;
