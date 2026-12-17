import { GROUND_KINDS, MODEL_ACTIONS, MODEL_LIMITS, MOODS, PLACE_LIMITS, SHAPES, type KitManifest, type Place, type Research, type Script } from "@shikoai/core";

export const DESIGN_SYSTEM = `You are the set designer of a short vertical 3D video. You build the places it happens in from a library of real 3D models, a kit of low-poly parts and simple shapes, as JSON. A camera will later fly through them.
Rules:
- One place per distinct setting of the story (1 to ${PLACE_LIMITS.places}), ids "place-1", "place-2", … in story order. Most videos need 1 or 2.
- Build first and big, near the centre (x and z close to 0), the subject the viewer must recognise: the monument, the flag, the rocket, the stadium. Give it an "id" so the camera can aim at it. Give an id to everything a shot may show close.
- 20 to 60 items per place. Use "repeat" (grid for city blocks, scatter for forests, rocks and houses, row for columns, lamps and people in line, ring around a square) instead of many single items.
- Metres: x and z from -${PLACE_LIMITS.span} to ${PLACE_LIMITS.span}, y from 0 (ground) to ${PLACE_LIMITS.height}; things stand on the ground unless they fly (y). The camera starts from the front, +z, looking toward -z: put the subject's face toward +z and backdrops toward -z.
- Leave room: big things 15–40 m apart, roads and squares open. Mountains and stars are backdrops, never the subject.
- Signs, screens, monuments with letters and flags only where they help the viewer recognise the place (at most ${PLACE_LIMITS.texts} texts, each ≤ ${PLACE_LIMITS.textLength} characters, in the video's language). Use the kit's real flags (flag-albania, flag-kosovo) for those countries; "flag" with colours otherwise.
- Real places: approximate them honestly with what the kit has (a capital: blocks, a main square, its known monument); never invent details that would pass as fact. Fiction may be imaginative.
- No logos and no real people's faces. Colours as "#rrggbb"; leave color out to use a part's natural colour.
- "sky" is the light: pick the mood that fits the story (night for celebrations with lights, dawn for beginnings, space for space, studio for data, noon or day for plain daylight).
- Motions: drive (cars, planes: toX/toZ is where they go), rise (rockets), orbit (satellites, round toX/toZ), spin (globes), bob, wave, pulse.
- Prefer a model (kind "model") whenever one fits: they look far better than parts and shapes. Models are already real size (each says how big), keep their own colours (no color) and face +z; use scale only to vary them a little. A repeat mixes a model's looks.
- People: the animated models (man, woman, soldier, …) with an "action" (${MODEL_ACTIONS.join(", ")}). Someone who sits needs a chair or bench under them and y at its seat height (0.45 for a chair or bench). Walkers get a drive motion. At most ${MODEL_LIMITS.people} animated people and ${MODEL_LIMITS.copies} model copies per place; for big crowds use the part "crowd".
- Small things (cups, food, laptops) stand on a table or counter: y at its top (0.75 for a table, 0.9 for a counter or kitchen, 1.05 for a bar) and give them an id so a close-up can find them.`;

function kitParts(manifest: KitManifest): string {
  const parts = manifest.parts.map((part) => `- ${part.name}: ${part.about}`);
  const models = manifest.models.map((model) => `- ${model.name}${model.animated ? " (animated)" : ""}: ${model.about}`);
  return [
    ...(models.length > 0 ? [`Models (kind "model"; real size, base on the ground, front toward +z):\n${models.join("\n")}`] : []),
    `Parts (kind "part"; base on the ground, front toward +z):\n${parts.join("\n")}`,
    `Shapes (kind "shape", size [width, height, depth] in metres): ${SHAPES.join(", ")}`,
    `Grounds: ${GROUND_KINDS.join(", ")} (hills 0–1 raise the land beyond 70 m). Skies: ${MOODS.join(", ")}.`,
  ].join("\n\n");
}

function story(script: Script): string {
  const lines = script.lines.map((line, i) => `${i + 1}. ${line.display}`).join("\n");
  return `Video: "${script.title}"${script.fiction ? " (fiction)" : ""}, mood "${script.mood}".\nLines:\n${lines}`;
}

export function designUserPrompt(script: Script, research: Research, manifest: KitManifest): string {
  const facts = research.facts.slice(0, 8).map((fact) => `- ${fact.text}`).join("\n");
  return [kitParts(manifest), story(script), facts ? `Facts about the real places and events:\n${facts}` : "", "Design the places of this video."]
    .filter(Boolean)
    .join("\n\n");
}

export function redesignUserPrompt(place: Place, reason: string, script: Script, manifest: KitManifest): string {
  return [
    kitParts(manifest),
    story(script),
    `This place was built, but its still doesn't work: "${reason}".\nThe place as it was:\n${JSON.stringify(place)}`,
    `Design "${place.id}" again so it shows what the lines need: the subject big and near the centre, with an id. Answer {"place": …}.`,
  ].join("\n\n");
}
