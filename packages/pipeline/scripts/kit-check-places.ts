// The built-place fixtures of the scene kit (kit/fixtures/*.json) as kit:check shots: every move each one lists.
import { scenePlanSchemaFor, type Place, type ScenePlan, type Shot } from "@shikoai/core";
import { kitDir, loadKitManifest } from "@shikoai/scenes";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

interface Fixture {
  shots: { camera: string; target: string }[];
  plan: unknown;
}

/** One place per fixture, renamed after its file so they can share one composition. */
export function placeShots(only?: string): { shots: Shot[]; plan: ScenePlan } {
  const manifest = loadKitManifest();
  const dir = path.join(kitDir(), "fixtures");
  const places: Place[] = [];
  const shots: Shot[] = [];
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".json"))) {
    const name = file.replace(/\.json$/, "");
    if (only && name !== only) continue;
    const fixture = JSON.parse(readFileSync(path.join(dir, file), "utf8")) as Fixture;
    const [first] = scenePlanSchemaFor(manifest).parse(fixture.plan).places;
    if (!first) continue;
    const place = { ...first, id: name };
    places.push(place);
    for (const { camera, target } of fixture.shots) {
      shots.push({ cueLine: 0, cueWord: "shot", set: name, camera, mood: place.sky, actors: [], options: { target }, letterbox: false });
    }
  }
  if (places.length === 0) throw new Error(`No fixture named ${only}`);
  return { shots: shots.map((shot, index) => ({ ...shot, cueLine: index + 1 })), plan: { places } };
}
