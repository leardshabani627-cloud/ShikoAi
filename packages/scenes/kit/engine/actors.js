// Everyone on screen: the hero on horseback, instanced infantry, people, cavalry, tents, banners and poles, and
// the cannon line. fill() places a list of {p, rot, pitch, roll, s, c}; block() and riders() make formations.
import * as THREE from "three";
import { H, MAT, flagTex, plainFlagTex, waveMaterial, flagGeometry, personGeo, horseGeo, makeHero, tentGeo, makeCannon } from "./props.js";
import { scene, timeU, V, G, castle, keepFlag } from "./world.js";

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), tmpC = new THREE.Color();
export const hero = makeHero(timeU); scene.add(hero);
const mk = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = true; im.count = 0; im.frustumCulled = false; scene.add(im); return im; };
export const INF = mk(personGeo(true, true), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), 3200);
export const PPL = mk(personGeo(false, false), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), 420);
export const CAV = mk(horseGeo(true), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), 420);
export const TENT = mk(tentGeo(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 700);
export const BAN = mk(flagGeometry(1.6, 1.1), waveMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.8 }), timeU, 0.18), 160);
const POLE = mk(new THREE.CylinderGeometry(0.04, 0.04, 4.2, 5).translate(0, 2.1, 0), MAT.wood, 160);
[INF, PPL, CAV, TENT, BAN].forEach((im) => { im.setColorAt(0, new THREE.Color()); });
export const cannons = [-14, -8, -2, 4, 10, 16].map((x, i) => { const c = makeCannon(); c.position.copy(G(x, 58 + (i % 2) * 3)); c.rotation.y = Math.PI; c.scale.setScalar(1.8); scene.add(c); return c; });

/** Army colours: the attackers, the defenders, a crowd, horses. */
export const PAL = { enemy: [0xb22222, 0xe8e2d4, 0x2a4a7a, 0x8a1818, 0xd8d0c0], ours: [0x2a2a2a, 0x5a1010, 0x3a3226, 0x1e1e24], crowd: [0x5a4a3a, 0x7a2020, 0x2e3440, 0x8a7a60, 0x403028], horse: [0x3a2a1c, 0x2a1e16, 0x4a3828, 0x1a1410] };
export const pick = (arr, k) => arr[Math.floor(Math.abs(Math.sin(k * 12.9898) * 43758.5453)) % arr.length];

export function fill(im, list, palette, salt = 0) {
  list.forEach((a, k) => {
    e.set(a.pitch || 0, a.rot || 0, a.roll || 0); q.setFromEuler(e); m4.compose(a.p, q, sc.setScalar(a.s || 1)); im.setMatrixAt(k, m4);
    im.setColorAt(k, tmpC.setHex(a.c ?? pick(palette, k + salt)));
  });
  im.count = list.length; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
}
/** A block of soldiers: centre, columns, rows, spacing, facing, marching speed along the facing. */
export function block(cx, cz, cols, rows, sp, rot, t, speed = 0, bob = 0.06, seed = 0) {
  const out = [], fx = Math.sin(rot), fz = Math.cos(rot);
  for (let i = 0; i < cols; i += 1) for (let j = 0; j < rows; j += 1) {
    const k = seed + i * 31 + j * 7, jx = Math.sin(k * 1.7) * 0.35, jz = Math.cos(k * 2.3) * 0.35;
    const lx = (i - cols / 2) * sp + jx, lz = (j - rows / 2) * sp + jz;
    const x = cx + lx * Math.cos(rot) + lz * fx + fx * speed * t, z = cz - lx * Math.sin(rot) + lz * fz + fz * speed * t;
    out.push({ p: V(x, H(x, z) + Math.abs(Math.sin(t * 6 + k)) * bob, z), rot: rot + Math.sin(k) * 0.06 });
  }
  return out;
}
/** A column of riders behind `lead`, `wide` abreast. */
export function riders(lead, n, rot, t, { wide = 4, sp = 3.2, gallop = 1, seed = 0 } = {}) {
  const out = [], fx = Math.sin(rot), fz = Math.cos(rot);
  for (let k = 0; k < n; k += 1) {
    const row = Math.floor(k / wide), c = k % wide - (wide - 1) / 2, j = Math.sin((k + seed) * 3.1) * 0.8;
    const x = lead.x - fx * (row + 1) * sp + fz * c * 2.4 + j, z = lead.z - fz * (row + 1) * sp - fx * c * 2.4 + j * 0.5;
    const ph = t * 9 * gallop + k * 1.3;
    out.push({ p: V(x, H(x, z) + Math.abs(Math.sin(ph)) * 0.28 * gallop, z), rot: rot + Math.sin(k) * 0.05, pitch: Math.sin(ph) * 0.06 * gallop });
  }
  return out;
}
const FLAGS = { "red-eagle": flagTex, red: plainFlagTex };
/** The hero at `p` facing `rot`; `gallop` 0..1; the banner shows the shot's flag option. */
export function heroAt(p, rot, t, gallop = 0, flag = "red-eagle") {
  hero.visible = true; hero.position.copy(p); hero.rotation.y = rot;
  const b = hero.userData.body, ph = t * 9;
  b.position.y = Math.abs(Math.sin(ph)) * 0.3 * gallop + Math.sin(t * 1.5) * 0.02; b.rotation.x = Math.sin(ph) * 0.06 * gallop;
  hero.userData.banner.visible = flag !== "none";
  if (FLAGS[flag]) hero.userData.flag.material.map = FLAGS[flag];
}
export function setKeepFlag(flag, raise = 1) {
  const top = castle.userData.flagTop;
  keepFlag.visible = flag !== "none";
  if (FLAGS[flag]) keepFlag.material.map = FLAGS[flag];
  keepFlag.position.set(top.x + 0.05, top.y - 5 + 5 * raise, top.z); keepFlag.rotation.y = 0.6;
}
export function resetActors() {
  [INF, PPL, CAV, TENT, BAN].forEach((im) => { im.count = 0; }); POLE.count = 0;
  hero.visible = false; keepFlag.visible = false; cannons.forEach((c) => { c.visible = false; });
  castle.userData.doors.forEach((d) => { d.rotation.y = 0; });
}
/** A pole under every banner. */
export function poles() {
  POLE.count = BAN.count;
  for (let k = 0; k < BAN.count; k += 1) { BAN.getMatrixAt(k, m4); const p = V().setFromMatrixPosition(m4); POLE.setMatrixAt(k, m4.makeTranslation(p.x, p.y - 4.0, p.z)); }
  POLE.instanceMatrix.needsUpdate = true;
}
export const bannerRow = (n, x0, dx, z0, dz, perRow, up = 4.0) => Array.from({ length: n }, (_, k) => ({ p: G(x0 + (k % perRow) * dx, z0 + Math.floor(k / perRow) * dz, up), rot: Math.PI / 2 }));
/** A war camp south of the castle: tents only where the valley opens (z > 86). */
export function campTents() {
  const tents = [];
  for (let i = 0; i < 640; i += 1) { const a = i * 2.39996, d = Math.sqrt(i / 640) * 95, x = Math.sin(a) * d * 0.55, z = 150 + Math.cos(a) * d; if (z > 86) tents.push({ p: G(x, z), rot: a, s: 0.8 + (i % 5) * 0.12 }); }
  fill(TENT, tents, [0xf0ece0, 0xe6dccb, 0xb22222, 0xd8cfbf, 0x2a5a3a]);
}
export const campFires = () => Array.from({ length: 26 }, (_, k) => ({ p: G(Math.sin(k * 2.4) * 46, 75 + k * 6.3, 0.8), spread: 0.6, size: 3.5, rise: 0.8 }));
