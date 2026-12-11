import { KitManifestSchema, type KitManifest } from "@shikoai/core";
import { readFileSync } from "node:fs";
import { cp } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The kit folder (engine, sets, builder, assets, stylesheet, manifest). Plain path math, so it also works inside Next. */
export function kitDir(): string {
  return path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "kit");
}

let cached: KitManifest | undefined;

/** The kit's menu, validated against core's schema. */
export function loadKitManifest(): KitManifest {
  cached ??= KitManifestSchema.parse(JSON.parse(readFileSync(path.join(kitDir(), "kit-manifest.json"), "utf8")));
  return cached;
}

/** Copies the kit's runtime files (not the manifest) into a composition folder. */
export async function copyKit(dir: string): Promise<void> {
  const kit = kitDir();
  for (const entry of ["assets", "engine", "sets", "builder", "kit.css"]) {
    await cp(path.join(kit, entry), path.join(dir, entry), { recursive: true });
  }
}
