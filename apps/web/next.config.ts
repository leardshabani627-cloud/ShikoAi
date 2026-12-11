import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";
import path from "node:path";

// One .env for the whole monorepo: load it from the repo root.
// Next runs with the app folder (apps/web) as the working directory.
// forceReload: Next has already loaded (and cached) the env of apps/web, which would make a
// plain second call return that cached env and skip the root .env.
const repoRoot = path.resolve(process.cwd(), "../..");
loadEnvConfig(repoRoot, process.env.NODE_ENV !== "production", undefined, true);

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source, so Next compiles them.
  transpilePackages: [
    "@shikoai/audio",
    "@shikoai/core",
    "@shikoai/director",
    "@shikoai/pipeline",
    "@shikoai/renderer",
    "@shikoai/research",
    "@shikoai/scenes",
  ],
  turbopack: { root: repoRoot },
};

export default nextConfig;
