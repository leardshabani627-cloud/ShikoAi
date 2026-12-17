import { KitManifestSchema, type KitManifest, type KitModel } from "@shikoai/core";
import { existsSync, readFileSync } from "node:fs";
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

/** Copies the model files a video uses (not the whole library) into its folder, with each pack's colour textures. */
export async function copyModels(dir: string, models: readonly KitModel[]): Promise<void> {
  const library = path.join(kitDir(), "models");
  const files = new Set(models.flatMap((model) => model.files));
  const packs = new Set([...files].map((file) => file.split("/")[0] ?? ""));
  for (const file of files) await cp(path.join(library, file), path.join(dir, "models", file));
  for (const pack of packs) {
    const textures = path.join(library, pack, "Textures");
    if (existsSync(textures)) await cp(textures, path.join(dir, "models", pack, "Textures"), { recursive: true });
  }
}

/** Copies the kit's runtime files (not the manifest or the model library) into a composition folder. */
export async function copyKit(dir: string): Promise<void> {
  const kit = kitDir();
  for (const entry of ["assets", "engine", "sets", "builder", "kit.css"]) {
    await cp(path.join(kit, entry), path.join(dir, entry), { recursive: true });
  }
}
