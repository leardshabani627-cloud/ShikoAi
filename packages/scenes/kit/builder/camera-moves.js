// Camera moves for a built place, aimed at a target (an item's bounding sphere). Pure numbers, no three.js:
// the director names a move and a target, never coordinates. The view looks from +z toward -z by default.

export const CAMERA_MOVES = ["establishing", "push-in", "pull-out", "orbit", "crane-up", "crane-down", "fly-over", "truck-left", "truck-right", "low-angle", "top-down", "close-up", "follow"];

const ease = (u) => u * u * (3 - 2 * u);
const mix = (a, b, k) => a + (b - a) * k;
/** The front-left three-quarter view every move starts from. */
const AZ = -0.45;

/** A point at azimuth `az`, `dist` metres out from the centre (horizontally) and `h` above it. */
const around = (c, az, dist, h) => [c[0] + Math.sin(az) * dist, c[1] + h, c[2] + Math.cos(az) * dist];
const offset = (c, dx, dy, dz) => [c[0] + dx, c[1] + dy, c[2] + dz];

// c: centre, r: radius, F: distance at which the target fills the frame, e: eased progress, span: half the place.
const MOVES = {
  establishing(c, r, F, e, span) {
    const d = Math.max(0.8 * F, 0.6 * span);
    return { pos: around(c, AZ + 0.25 * e, d, 0.7 * d), look: c };
  },
  "push-in": (c, r, F, e) => ({ pos: around(c, AZ, mix(1.5, 1.05, e) * F, 0.25 * mix(1.5, 1.05, e) * F), look: c }),
  "pull-out": (c, r, F, e) => ({ pos: around(c, AZ, mix(0.95, 1.9, e) * F, mix(0.2, 0.5, e) * mix(0.95, 1.9, e) * F), look: c }),
  orbit: (c, r, F, e) => ({ pos: around(c, AZ + 1.4 * e, 1.25 * F, 0.45 * r), look: c }),
  "crane-up": (c, r, F, e) => ({ pos: around(c, AZ, 1.25 * F, mix(-0.6, 1.6, e) * r), look: offset(c, 0, mix(-0.3, 0.2, e) * r, 0) }),
  "crane-down": (c, r, F, e) => ({ pos: around(c, AZ, 1.25 * F, mix(1.8, -0.4, e) * r), look: offset(c, 0, mix(0.2, -0.2, e) * r, 0) }),
  "fly-over": (c, r, F, e) => ({ pos: offset(c, mix(-0.7, 0.7, e) * F, 0.8 * F, 0.75 * F), look: offset(c, mix(-0.25, 0.25, e) * F, 0, 0) }),
  "truck-left": (c, r, F, e) => ({ pos: offset(c, mix(0.45, -0.45, e) * F, 0.25 * r, 1.2 * F), look: offset(c, mix(0.15, -0.15, e) * F, 0, 0) }),
  "truck-right": (c, r, F, e) => ({ pos: offset(c, mix(-0.45, 0.45, e) * F, 0.25 * r, 1.2 * F), look: offset(c, mix(-0.15, 0.15, e) * F, 0, 0) }),
  "low-angle": (c, r, F, e) => ({ pos: [c[0] + mix(0.2, 0.08, e) * F, 0.8, c[2] + mix(1.05, 0.9, e) * F], look: offset(c, 0, 0.4 * r, 0) }),
  "top-down": (c, r, F, e) => ({ pos: around(c, AZ + 0.4 * e, 0.06 * F, mix(1.35, 1.15, e) * F), look: c }),
  "close-up": (c, r, F, e) => ({ pos: around(c, AZ + 0.15 * e, mix(1.05, 0.92, e) * F, 0.15 * mix(1.05, 0.92, e) * F), look: c }),
  follow: (c, r, F) => ({ pos: offset(c, 0.25 * F, 0.45 * F, 1.5 * F), look: c }),
};

/**
 * Where the camera is and what it looks at, at progress `u` (0–1) of the shot. `target` is
 * `{ center: [x, y, z], radius, fit? }`, `fit` being the distance at which it fills the frame (default 2.4 × radius);
 * `bounds` the place's box `{ min, max }`, which sets how wide the establishing view goes. An unknown move falls back
 * to establishing.
 */
export function cameraMove(move, target, bounds, u) {
  const r = Math.max(2, target.radius), F = Math.max(target.fit ?? 2.4 * r, 1.4 * r, 8);
  const span = Math.max(20, (bounds.max[0] - bounds.min[0]) / 2, (bounds.max[2] - bounds.min[2]) / 2);
  const shot = (MOVES[move] ?? MOVES.establishing)(target.center, r, F, ease(Math.min(1, Math.max(0, u))), span);
  return { pos: [shot.pos[0], Math.max(0.8, shot.pos[1]), shot.pos[2]], look: shot.look };
}
