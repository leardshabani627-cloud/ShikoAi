// Motions of built-place items at video time t: spin, bob, drive, rise, orbit, wave, pulse. Matrices only;
// a repeated item moves each instance (bob, spin, rise, wave, pulse) or the whole layout (drive, orbit).
import { placeObject, setInstance } from "./items.js";

/** The transform `base` moved by `motion` at time t; `i` staggers instances. */
export function moved(motion, base, t, i = 0) {
  const s = motion.speed ?? 1, tr = { ...base };
  if (motion.type === "spin") tr.rot = base.rot + s * t;
  if (motion.type === "bob") tr.y = base.y + Math.sin(t * 2 * s + i * 1.7) * 0.5 * base.scale;
  if (motion.type === "rise") tr.y = Math.min(base.y + 1.5 * s * t * t, 400);
  if (motion.type === "wave") tr.tilt = Math.sin(t * 2 * s + i) * 0.08;
  if (motion.type === "pulse") tr.scale = base.scale * (1 + 0.06 * Math.sin(t * 4 * s + i));
  if (motion.type === "drive") Object.assign(tr, drive(motion, base, t, s));
  if (motion.type === "orbit") Object.assign(tr, orbit(motion, base, t, s));
  return tr;
}

function drive(motion, base, t, s) {
  const tx = motion.toX ?? base.x + Math.sin(base.rot) * 200, tz = motion.toZ ?? base.z + Math.cos(base.rot) * 200;
  const dx = tx - base.x, dz = tz - base.z, len = Math.hypot(dx, dz) || 1, k = Math.min(1, (s * 10 * t) / len);
  return { x: base.x + dx * k, z: base.z + dz * k, rot: Math.atan2(dx, dz) };
}

function orbit(motion, base, t, s) {
  const cx = motion.toX ?? 0, cz = motion.toZ ?? 0, r = Math.hypot(base.x - cx, base.z - cz) || 10;
  const a = Math.atan2(base.x - cx, base.z - cz) + s * 0.35 * t;
  return { x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r, rot: a + Math.PI / 2 };
}

const PER_INSTANCE = new Set(["spin", "bob", "rise", "wave", "pulse"]);

/** Moves one built item to time t. Returns how far its first instance moved, for a camera that follows it. */
export function applyMotion(entry, motion, t) {
  if (!motion) return [0, 0, 0];
  const base = entry.transforms[0], first = moved(motion, base, t, 0);
  if (!entry.instanced) { placeObject(entry.object, first); return [first.x - base.x, first.y - base.y, first.z - base.z]; }
  if (!PER_INSTANCE.has(motion.type)) { entry.object.position.set(first.x - base.x, first.y - base.y, first.z - base.z); return [first.x - base.x, first.y - base.y, first.z - base.z]; }
  if (entry.people) {
    entry.object.children.forEach((holder, i) => placeObject(holder, moved(motion, entry.transforms[i], t, i)));
    return [first.x - base.x, first.y - base.y, first.z - base.z];
  }
  for (const mesh of entry.object.children) {
    // A model repeat splits its copies over its looks: each mesh knows which transforms it draws.
    const indices = mesh.userData.indices ?? entry.transforms.map((_, i) => i);
    indices.forEach((ti, k) => setInstance(mesh, k, moved(motion, entry.transforms[ti], t, ti)));
    mesh.instanceMatrix.needsUpdate = true;
  }
  return [first.x - base.x, first.y - base.y, first.z - base.z];
}
