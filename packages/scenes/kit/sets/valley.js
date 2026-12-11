// The long valley below the castle: an army on the march, cavalry on the flanks, banners, a camp, the hero riding
// past the ranks, and riders hidden in the forest above the road.
import { V, G } from "../engine/world.js";
import { INF, CAV, BAN, PAL, fill, block, riders, heroAt, bannerRow, campTents } from "../engine/actors.js";

const has = (shot, actor) => shot.actors.includes(actor);
const along = (keys, u, ease) => { const [p0, l0, p1, l1] = keys, k = ease(u); return { pos: p0.clone().lerp(p1, k), look: l0.clone().lerp(l1, k) }; };
const smoothU = (x) => -(Math.cos(Math.PI * x) - 1) / 2;

const STAGE = {
  "aerial-drift"(t, shot) {
    if (has(shot, "infantry")) { const inf = []; for (let b = 0; b < 12; b += 1) inf.push(...block(-36 + (b % 4) * 24, 110 + Math.floor(b / 4) * 60, 14, 16, 1.4, Math.PI, t - 2, 1.0, 0.06, b * 1000)); fill(INF, inf.slice(0, 3200), PAL.enemy); }
    if (has(shot, "cavalry")) fill(CAV, [...riders(V(-62, 0, 90), 120, Math.PI, t, { wide: 6, gallop: 0.4 }), ...riders(V(62, 0, 90), 120, Math.PI, t, { wide: 6, gallop: 0.4, seed: 5 })], PAL.horse);
    if (has(shot, "banners")) fill(BAN, bannerRow(48, -40, 11, 104 - (t - 2), 34, 8), [0xb01818, 0x1e6a3a, 0xc8a040]);
    if (has(shot, "tents")) campTents();
    return { smoke: [{ p: V(0, 2, 160), spread: 60, rate: 0.1, size: 26, color: 0xcdb79a, rise: 6, op: 0.25 }] };
  },
  "army-flyover"(t, shot) {
    if (has(shot, "infantry")) fill(INF, [0, 1, 2, 3, 4, 5].flatMap((b) => block(-14 + (b % 2) * 28, 110 + Math.floor(b / 2) * 34, 20, 22, 1.3, Math.PI, t - 40, 1.5, 0.06, b * 500)), PAL.enemy);
    if (has(shot, "banners")) fill(BAN, bannerRow(24, -26, 10.5, 100 - (t - 40) * 1.5, 30, 6), [0xb01818, 0x1e6a3a]);
    if (has(shot, "tents")) campTents();
    return { smoke: [{ p: V(0, 1, 150), spread: 40, rate: 0.15, size: 16, color: 0xcdb08a, rise: 4, op: 0.22 }] };
  },
  "low-march"(t, shot, u) {
    const x = -14 + 22 * u;
    if (has(shot, "hero")) heroAt(G(x, 112), Math.PI / 2, t, 0.5, shot.options.flag || "none");
    if (has(shot, "infantry")) fill(INF, block(-6, 133, 46, 18, 1.5, Math.PI, t, 0, 0.03, 50), PAL.enemy);
    if (has(shot, "banners")) fill(BAN, bannerRow(14, -38, 5.6, 124, 0, 14), [0xb01818, 0x1e6a3a]);
    return { focus: G(x, 112) };
  },
  "hill-watch"(t, shot) {
    if (has(shot, "cavalry")) { const list = []; for (let i = 0; i < 90; i += 1) list.push({ p: G(58 + (i % 9) * 1.9 + Math.sin(i) * 0.6, 106 + Math.floor(i / 9) * 2.9), rot: -Math.PI / 2 - 0.2 }); fill(CAV, list, PAL.ours); }
    if (has(shot, "infantry")) fill(INF, [0, 1, 2, 3].flatMap((b) => block(-14 + (b % 2) * 28, 115 + Math.floor(b / 2) * 34, 20, 22, 1.3, Math.PI, t - 40, 1.5, 0.06, b * 500)), PAL.enemy);
    return {};
  },
};

export default {
  stage(t, u, shot) { return STAGE[shot.camera](t, shot, u); },
  cameras: {
    "aerial-drift": (u) => along([V(-6, 62, 28), V(0, 0, 175), V(10, 50, 52), V(0, 0, 190)], u, smoothU),
    "army-flyover": (u) => along([G(72, 126, 10), V(0, 0, 128), G(68, 116, 8), V(0, 0, 120)], u, smoothU),
    "low-march": (u) => { const x = -14 + 22 * u; return { pos: G(x - 3, 100, 2.4), look: G(x + 2.5, 114, 2.2) }; },
    "hill-watch": (u) => along([G(83, 129, 3.0), G(62, 116, 1.0), G(81, 127, 2.6), G(62, 116, 1.0)], u, smoothU),
  },
};
