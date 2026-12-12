import type { KitManifest, Mood, Script, Shot, ShotList, StillVerdict } from "@shikoai/core";

/** The built places of a manifest (sets whose camera moves aim at a target). */
export const placeSets = (manifest: KitManifest): string[] => Object.keys(manifest.sets).filter((name) => manifest.sets[name]?.options.target);
const isPlace = (manifest: KitManifest, setName: string) => Boolean(manifest.sets[setName]?.options.target);
const VOID: [string, string] = ["title-void", "push"];

/** The title void is black on purpose (embers behind one big word or number): the brightness check doesn't apply. */
export const isDarkByDesign = (setName: string) => setName === VOID[0];

/** The mood a set can show: the shot's own if the set has it, else the set's first (a place has only its sky). */
const moodFor = (manifest: KitManifest, setName: string, mood: Mood): Mood => {
  const moods = manifest.sets[setName]?.moods ?? [];
  return moods.includes(mood) ? mood : (moods[0] ?? mood);
};

/** Moves a shot to another set and camera, keeping only the actors and options that set has. */
export function moveShot(shot: Shot, manifest: KitManifest, setName: string, camera: string): Shot {
  const set = manifest.sets[setName];
  if (!set?.cameras.some((c) => c.name === camera)) return shot;
  const actors = shot.actors.filter((actor) => set.actors.some((a) => a.name === actor));
  const kept = Object.fromEntries(Object.entries(shot.options).filter(([key, value]) => set.options[key]?.includes(value)));
  const options = set.options.target && !kept.target ? { ...kept, target: "center" } : kept;
  const fallbackActors = actors.length ? actors : set.actors.slice(0, 2).map((a) => a.name);
  const overlay = shot.overlay && (setName === "title-void" || !["wait", "big-word"].includes(shot.overlay.kind)) ? shot.overlay : undefined;
  const mood = moodFor(manifest, setName, shot.mood);
  return { ...shot, set: setName, camera, mood, actors: fallbackActors, options, ...(overlay ? { overlay } : { overlay: undefined }) };
}

/**
 * A blank still: first the set's safe camera (on a built place: establishing, over the whole place), then the
 * kit's fallback shot; a built place falls back to the title void, not to a medieval set.
 */
export function safeShot(shot: Shot, manifest: KitManifest): Shot {
  const set = manifest.sets[shot.set];
  if (set && shot.camera !== set.safeCamera) {
    const moved = moveShot(shot, manifest, shot.set, set.safeCamera);
    return set.options.target ? { ...moved, options: { ...moved.options, target: "center" } } : moved;
  }
  if (isPlace(manifest, shot.set) && manifest.sets[VOID[0]]) return moveShot(shot, manifest, ...VOID);
  return moveShot(shot, manifest, manifest.fallback.set, manifest.fallback.camera);
}

/** A built place the reviewer still rejects after its redesign: the title void. */
export const voidShot = (shot: Shot, manifest: KitManifest): Shot => (manifest.sets[VOID[0]] ? moveShot(shot, manifest, ...VOID) : safeShot(shot, manifest));

/** What the reviewer asked for, if the kit has it; otherwise the shot unchanged. */
export function reviewedShot(shot: Shot, verdict: StillVerdict, manifest: KitManifest): Shot {
  if (verdict.verdict === "camera" && verdict.camera) return moveShot(shot, manifest, shot.set, verdict.camera);
  if (verdict.verdict === "set" && verdict.set) return moveShot(shot, manifest, verdict.set, verdict.camera ?? manifest.sets[verdict.set]?.safeCamera ?? "");
  return shot;
}

const SAFE_ROTATION: readonly [string, string][] = [
  ["ridge-rider", "push-in"],
  ["valley", "aerial-drift"],
  ["castle", "orbit-aerial"],
  ["ridge-rider", "orbit-back"],
  ["valley", "army-flyover"],
  ["castle", "crane-rise"],
];

/**
 * The shot list used when the director's answer can't be used: one shot per spoken line from a rotation
 * of the kit's surest shots, starting and ending on the fallback shot so the video still loops.
 */
export function fallbackShots(script: Script, manifest: KitManifest): ShotList {
  const places = placeSets(manifest);
  const rotation: [string, string][] = places.length ? places.flatMap((p): [string, string][] => [[p, "orbit"], [p, "establishing"]]) : [...SAFE_ROTATION];
  const usable = rotation.filter(([set, camera]) => manifest.sets[set]?.cameras.some((c) => c.name === camera));
  const home: [string, string] = places[0] ? [places[0], "establishing"] : [manifest.fallback.set, manifest.fallback.camera];
  const lines = script.lines.slice(0, 14);
  const shots = lines.map((line, i): Shot => {
    const last = i === lines.length - 1 && i > 0;
    const [set, camera] = i === 0 || last ? home : (usable[i % Math.max(1, usable.length)] ?? home);
    const actors = manifest.sets[set]?.actors.slice(0, 2).map((a) => a.name) ?? [];
    return { cueLine: i + 1, cueWord: line.display.split(/\s+/)[0] ?? "", set, camera, mood: moodFor(manifest, set, script.mood), actors, options: isPlace(manifest, set) ? { target: "center" } : {}, letterbox: i === 0 };
  });
  for (let last = shots.at(-1); last && shots.length < 4; last = shots.at(-1)) {
    shots.push({ ...last, camera: manifest.sets[last.set]?.cameras[shots.length % 2]?.name ?? last.camera });
  }
  return { shots };
}
