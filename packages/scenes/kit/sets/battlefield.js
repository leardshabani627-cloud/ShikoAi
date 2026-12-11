// An open field far down the valley: two armies facing each other with the hero in front, the hero turning to
// lead his riders away, a night or day charge seen from the side, and a cavalry charge that breaks a block.
import { ease, seg, clamp01 } from "../assets/vendor/mf-three.js";
import { H } from "../engine/props.js";
import { V, G } from "../engine/world.js";
import { INF, CAV, PAL, pick, fill, block, riders, heroAt } from "../engine/actors.js";
import { setTorches } from "../engine/effects.js";

const has = (shot, actor) => shot.actors.includes(actor);
const HERO = () => G(8, 176);
const flagOf = (shot) => shot.options.flag || "red-eagle";
const fieldSmoke = [{ p: V(0, 1, 205), spread: 36, rate: 0.22, size: 14, color: 0x6a5a50, rise: 10, op: 0.55 }, { p: V(-20, 1, 210), spread: 20, rate: 0.3, size: 10, color: 0x3a3230, rise: 14, op: 0.6 }];
const fieldFire = () => [V(-18, 1, 207), V(14, 1, 203), V(30, 1, 212), V(-34, 1, 200)].map((p) => ({ p, spread: 2, size: 6, rise: 1.5 }));

function lines(t, shot, both = true) {
  if (!has(shot, "infantry")) return;
  const front = block(0, 196, 50, 14, 1.3, 0, t, 0, 0.25, 7);
  const back = both ? block(0, 214, 50, 14, 1.3, Math.PI, t, 0, 0.25, 9000).map((a) => ({ ...a, c: pick([0x3a4a6a, 0x6a6a72, 0x4a3a2a], a.p.x * 3) })) : [];
  fill(INF, [...front, ...back], PAL.enemy);
}
const STAGE = {
  "behind-hero"(t, u, shot) {
    const hp = HERO();
    if (has(shot, "hero")) heroAt(hp, 0, t, 0, "none");
    lines(t, shot);
    if (has(shot, "cavalry")) fill(CAV, riders(V(hp.x, 0, hp.z + 4), 24, 0, t, { wide: 12, gallop: 0.15 }).filter((a) => Math.abs(a.p.x - hp.x) > 5), PAL.ours);
    return { focus: hp, smoke: has(shot, "smoke") ? fieldSmoke : [], fire: has(shot, "fire") ? fieldFire() : [] };
  },
  "turn-around"(t, u, shot) {
    const turnK = ease.inOutCubic(seg(t, shot.t, 0.9)), run = Math.max(0, t - shot.t - 0.7), hp = HERO().add(V(0, 0, -run * 9)); hp.y = H(hp.x, hp.z);
    if (has(shot, "hero")) heroAt(hp, Math.PI * turnK, t, clamp01(run * 2), "none");
    lines(t, shot, false);
    if (has(shot, "cavalry")) fill(CAV, riders(V(hp.x, 0, hp.z), 12, Math.PI * turnK, t, { wide: 4, gallop: clamp01(run * 2) }), PAL.ours);
    return { focus: hp, track: hp, smoke: has(shot, "smoke") ? fieldSmoke.slice(0, 1) : [], dust: [{ p: hp.clone().add(V(0, 0.4, 4)), spread: 3, rate: 0.8, size: 4, color: 0x8a7458, rise: 2 }] };
  },
  "charge-side"(t, u, shot) {
    const lead = G(-12, 250 - 13 * (t - shot.t));
    if (has(shot, "hero")) heroAt(lead, Math.PI, t, 1, flagOf(shot));
    const list = has(shot, "cavalry") ? riders(lead, 110, Math.PI, t, { wide: 4, sp: 3.4 }) : [];
    fill(CAV, list, PAL.ours);
    if (shot.mood === "night") setTorches(list.filter((_, k) => k % 3 === 0).map((a) => a.p.clone().add(V(0.5, 3.1, 0))));
    return { focus: lead, track: lead, fire: has(shot, "fire") ? fieldFire() : [] };
  },
  "clash-wide"(t, u, shot) {
    const run = t - shot.t, list = [];
    if (has(shot, "cavalry")) for (let i = 0; i < 220; i += 1) { const lane = i % 22, row = Math.floor(i / 22), x = 74 + row * 4 - run * 21 + Math.sin(i) * 1.2, z = 100 + lane * 2.4; list.push({ p: V(x, H(x, z) + Math.abs(Math.sin(t * 9 + i)) * 0.28, z), rot: -Math.PI / 2, pitch: Math.sin(t * 9 + i) * 0.07 }); }
    fill(CAV, list, PAL.ours);
    const brk = list.length ? clamp01((run - 1.7) / 1.2) : 0;
    if (has(shot, "infantry")) fill(INF, block(-4, 122, 26, 22, 1.4, Math.PI, t, 0, 0.1 + brk * 0.3, 77).map((a, i) => ({ ...a, p: a.p.clone().add(V(-brk * (3 + Math.sin(i) * 4), 0, Math.cos(i * 1.7) * brk * 3)), rot: a.rot + brk * Math.sin(i * 3) * 2 })), PAL.enemy);
    return { dust: [{ p: V(Math.max(14, 80 - run * 21), 1, 125), spread: 12, rate: 0.4, size: 6, color: 0xb8a078, rise: 4, op: 0.16 }] };
  },
};

export default {
  stage(t, u, shot) { return STAGE[shot.camera](t, u, shot); },
  cameras: {
    "behind-hero": (u) => { const h = HERO(); return { pos: h.clone().add(V(3.5 - 1.5 * u, 2.6, -12 + 2 * u)), look: h.clone().add(V(-1, 2.6, 22)) }; },
    "turn-around": (u, flags) => { const h0 = HERO(), h = flags.track || h0; return { pos: h0.clone().add(V(3.5, 1.7, -11 - 2 * u)), look: h.clone().add(V(0, 2.4, 0)) }; },
    "charge-side": (u, flags) => { const L = flags.track || G(-12, 250); return { pos: L.clone().add(V(10, 3.6, -9 + 4 * u)), look: L.clone().add(V(0, 1.6, 7)) }; },
    "clash-wide": (u) => ({ pos: G(34 - 4 * u, 168 - 6 * u, 11 - 3 * u), look: G(62 - 44 * u, 118, 2) }),
  },
};
