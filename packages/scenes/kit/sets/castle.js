// The castle on its peak: aerial orbits, the gate opening for riders, the flag going up the keep, the siege camp
// below with its cannon line, and the view from the walls at night.
import { ease, seg } from "../assets/vendor/mf-three.js";
import { V, G, castle } from "../engine/world.js";
import { CASTLE_Y } from "../engine/props.js";
import { INF, PPL, CAV, BAN, PAL, fill, block, riders, heroAt, setKeepFlag, campTents, campFires, cannons } from "../engine/actors.js";
import { setTorches } from "../engine/effects.js";

const has = (shot, actor) => shot.actors.includes(actor);
const flagOf = (shot) => shot.options.flag || "red-eagle";
const along = (p0, l0, p1, l1, u) => { const k = ease.inOutSine(u); return { pos: p0.clone().lerp(p1, k), look: l0.clone().lerp(l1, k) }; };
const wallPeople = (angles) => angles.map((a) => ({ p: V(Math.sin(a) * 11.3, CASTLE_Y + 5.4, Math.cos(a) * 11.3), rot: a }));

function siegeCamp(t, shot, inf) {
  if (has(shot, "camp")) { campTents(); fill(BAN, Array.from({ length: 40 }, (_, k) => ({ p: G(Math.sin(k * 2.4) * 40, 110 + k * 3.2, 3.2), rot: Math.PI / 2 })), [0xb01818, 0x1e6a3a]); }
  if (has(shot, "cannons")) cannons.forEach((c) => { c.visible = true; });
  if (has(shot, "infantry") && inf) fill(INF, [0, 1, 2, 3].flatMap((b) => block(-30 + b * 20, 70, 14, Math.ceil(inf / 56), 1.4, Math.PI, t, 0, 0.04, b * 77)), PAL.enemy);
}

const STAGE = {
  "orbit-aerial"(t, u, shot) {
    setKeepFlag(flagOf(shot));
    if (has(shot, "crowd")) fill(PPL, Array.from({ length: 16 }, (_, k) => { const a = 0.4 + k * 0.38; return { p: V(Math.sin(a) * 11.2, CASTLE_Y + 5.4, Math.cos(a) * 11.2), rot: a, s: 0.95 }; }), PAL.crowd);
    return { focus: V(0, CASTLE_Y, 0) };
  },
  "gate-push"(t, u, shot) {
    castle.userData.doors.forEach((d, k) => { d.rotation.y = (k ? -1 : 1) * 1.6 * ease.outCubic(seg(u, 0.1, 0.7)); });
    setKeepFlag(flagOf(shot));
    const lead = G(5.5, 34 - 8 * u);
    if (has(shot, "hero")) heroAt(lead, Math.PI, t, 0.4, flagOf(shot));
    if (has(shot, "cavalry")) fill(CAV, riders(lead, 30, Math.PI, t, { wide: 3, gallop: 0.4 }), PAL.ours);
    return { focus: V(3, CASTLE_Y, 12) };
  },
  "flag-raise"(t, u, shot) {
    setKeepFlag(flagOf(shot), ease.inOutCubic(seg(t, shot.t + 0.25, 1.5)));
    if (has(shot, "crowd")) {
      const crowd = []; for (let i = 0; i < 260; i += 1) { const a = i * 2.39996, d = 2 + Math.sqrt(i / 260) * 7.5, x = Math.sin(a) * d + 1.5, z = Math.cos(a) * d + 2; crowd.push({ p: V(x, CASTLE_Y - 2 + Math.max(0, Math.sin(t * 7 + i)) * 0.25, z), rot: Math.atan2(-3 - x, -3 - z) }); }
      fill(PPL, crowd, PAL.crowd);
    }
    if (has(shot, "hero")) heroAt(V(-0.5, CASTLE_Y - 2, 1.5), Math.PI * 1.2, t, 0, "none");
    return { focus: V(0, CASTLE_Y, 0) };
  },
  "crane-rise"(t, u, shot) { setKeepFlag(flagOf(shot)); return { focus: V(0, CASTLE_Y, 0), birds: true, birdsAt: V(-30, CASTLE_Y, -10) }; },
  "siege-wide"(t, u, shot) { setKeepFlag(flagOf(shot)); siegeCamp(t, shot, 1400); return { smoke: [{ p: V(0, 2, 150), spread: 50, rate: 0.1, size: 18, color: 0x9a9088, rise: 14, op: 0.3 }] }; },
  "cannon-fire"(t, u, shot, boom) {
    siegeCamp(t, { ...shot, actors: [...shot.actors, "cannons"] }, 0);
    return { smoke: boom > 0.02 ? cannons.map((c) => ({ p: c.position.clone().add(V(0, 3.5, -8)), spread: 2.5, rate: 0.35, size: 5, color: 0x9a948c, rise: 4, op: 0.45 * Math.sqrt(boom) })) : [] };
  },
  "wall-top"(t, u, shot) {
    siegeCamp(t, shot, 0);
    const ang = Array.from({ length: 24 }, (_, k) => -0.6 + k * 0.27).filter((a) => a < 0.1 || a > 0.9);
    if (has(shot, "crowd")) { fill(PPL, wallPeople(ang), PAL.crowd); setTorches(ang.map((a) => V(Math.sin(a) * 11.6 + 0.3, CASTLE_Y + 7.6, Math.cos(a) * 11.6))); }
    return { fire: has(shot, "fire") ? campFires() : [] };
  },
};

export default {
  stage(t, u, shot, boom) { return STAGE[shot.camera](t, u, shot, boom); },
  cameras: {
    "orbit-aerial": (u) => { const a = 0.55 + 0.55 * u, R = 78 - 10 * u; return { pos: V(Math.sin(a) * R, 46 - 6 * u, Math.cos(a) * R), look: V(0, CASTLE_Y + 2, 0) }; },
    "gate-push": (u) => ({ pos: V(9.5 - 1.5 * u, CASTLE_Y - 1.0 + 0.4 * u, 34 - 6 * u), look: V(6, CASTLE_Y + 2.5, 10) }),
    "flag-raise": (u) => along(V(5, CASTLE_Y + 0.6, 7), V(-3, CASTLE_Y + 21, -3), V(3.2, CASTLE_Y + 0.4, 4.4), V(-3, CASTLE_Y + 22, -3), u),
    "crane-rise": (u) => along(V(4, CASTLE_Y + 5, 34), V(0, CASTLE_Y + 4, 0), V(10, CASTLE_Y + 46, 62), V(0, CASTLE_Y, 0), u),
    "siege-wide": (u) => along(V(34, 44, 215), V(0, CASTLE_Y - 4, 0), V(22, 36, 180), V(0, CASTLE_Y - 2, 0), u),
    "cannon-fire": (u) => along(G(1.5, 71, 2.6), G(-2, 56, 2.4), G(1.0, 69, 2.3), G(-2, 56, 2.8), u),
    "wall-top": (u) => along(V(6.5, CASTLE_Y + 8.5, 13.5), V(6, 2, 80), V(6, CASTLE_Y + 8, 14.5), V(4, 0, 90), u),
  },
};
