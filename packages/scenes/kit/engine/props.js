// Models for the ShikoAi 3D kit, all built in code: terrain height, canvas textures (stone, flags), the castle on
// its peak, people, horses with riders, the hero with cape and crested helmet, tents, cannons, banners and trees.
// Ported from the owner's Skanderbeg video. Seeded randomness only.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rng } from "../assets/vendor/mf-three.js";

const r = rng("shikoai-props");
export const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const CASTLE_Y = 31;

// ---- terrain: castle mount at the origin, a long valley to the south (+z), forested hills either side ---------
export function H(x, z) {
  const rr = Math.hypot(x, z);
  const valley = (1 - smooth(48, 95, Math.abs(x))) * smooth(12, 50, z);
  const hills = 15 + 10 * Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017) + 5 * Math.sin(x * 0.07 + z * 0.05) + 2.5 * Math.sin(x * 0.17 - z * 0.13);
  const far = smooth(140, 420, Math.abs(x) + Math.max(0, -z) * 1.2) * 55;
  const mount = CASTLE_Y * Math.exp(-Math.pow(Math.max(0, rr - 12) / 26, 2)); // Krujë is the peak; the hills fall away around it
  let y = hills * (1 - valley) * smooth(14, 60, rr) + far + mount + 0.25 * Math.sin(x * 0.5) * Math.cos(z * 0.45);
  if (rr < 12) y = y + (CASTLE_Y - y) * smooth(12, 9, rr);
  return y;
}

// ---- textures -------------------------------------------------------------------------------------------------------
export function canvasTex(w, h, paint, repeat = [1, 1]) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4;
  return t;
}
export const stoneTex = (base = 150) => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#4d4942"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = -r() * 50; x < w; x += 40 + r() * 46) {
    const l = base - 25 + r() * 50, bw = 38 + r() * 44; g.fillStyle = `rgb(${l},${l - 6},${l - 16})`;
    g.beginPath(); g.roundRect(x + 2, y + 2, bw - 4, 28, 5); g.fill();
  }
});
export const glowTex = canvasTex(128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
export const smokeTex = canvasTex(256, 256, (g) => {
  for (let i = 0; i < 36; i += 1) {
    const x = 60 + r() * 136, y = 60 + r() * 136, rad = 26 + r() * 50, gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(255,255,255,0.32)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
});
/** The black double-headed eagle, drawn symmetric about the centre of the flag. */
export function eagle(g, cx, cy, s) {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.fillStyle = "#0b0b0b";
  for (const k of [1, -1]) {
    g.save(); g.scale(k, 1);
    g.beginPath(); g.moveTo(8, -40); g.bezierCurveTo(20, -70, 34, -86, 46, -92); g.lineTo(62, -98); g.lineTo(70, -92); g.lineTo(58, -86); g.lineTo(54, -78);
    g.bezierCurveTo(42, -70, 30, -54, 24, -36); g.closePath(); g.fill(); // neck and head with beak
    g.beginPath(); g.moveTo(16, -34);
    const wing = [[60, -76], [120, -92], [150, -88], [126, -70], [150, -62], [122, -48], [144, -36], [114, -26], [134, -12], [102, -6], [118, 8], [84, 6], [60, 4], [30, 10]];
    wing.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(10, 40); g.lineTo(26, 74); g.lineTo(40, 76); g.lineTo(30, 86); g.lineTo(16, 80); g.lineTo(6, 50); g.closePath(); g.fill(); // leg
    g.beginPath(); g.moveTo(6, 56); g.lineTo(30, 112); g.lineTo(14, 106); g.lineTo(10, 122); g.lineTo(0, 108); g.closePath(); g.fill(); // tail
    g.restore();
  }
  g.beginPath(); g.ellipse(0, 6, 24, 56, 0, 0, Math.PI * 2); g.fill();
  g.restore();
}
export const plainFlagTex = canvasTex(64, 44, (g, w, h) => { g.fillStyle = "#e41e20"; g.fillRect(0, 0, w, h); });
export const flagTex = canvasTex(1024, 700, (g, w, h) => {
  g.fillStyle = "#e41e20"; g.fillRect(0, 0, w, h);
  eagle(g, w / 2, h / 2 + 10, 2.15);
});

// ---- materials ---------------------------------------------------------------------------------------------------
export const MAT = {
  stone: new THREE.MeshStandardMaterial({ map: stoneTex(), roughness: 0.95 }),
  stone2: new THREE.MeshStandardMaterial({ map: stoneTex(175), roughness: 0.92 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x7a3a26, roughness: 0.85 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x3b2818, roughness: 0.9 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x9aa2aa, metalness: 0.9, roughness: 0.28 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd8a640, metalness: 1, roughness: 0.3 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x17161a, roughness: 0.85 }),
  cape: new THREE.MeshStandardMaterial({ color: 0x9a0e14, roughness: 0.75, side: THREE.DoubleSide }),
  horse: new THREE.MeshStandardMaterial({ color: 0x2a1e16, roughness: 0.6 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf0ece4, roughness: 0.8 }),
};
export function waveMaterial(base, timeU, amp = 0.16) {
  base.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = timeU;
    sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace("#include <begin_vertex>",
      `#include <begin_vertex>
       float ph = 0.0;
       #ifdef USE_INSTANCING
         ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.21;
       #endif
       float k = max(0.0, position.x);
       transformed.z += sin(position.x * 2.4 - uTime * 7.0 + ph) * ${amp.toFixed(3)} * k;
       transformed.y += cos(position.x * 1.6 - uTime * 4.5 + ph) * 0.04 * k;`);
  };
  return base;
}
export function flagGeometry(w, h) { const g = new THREE.PlaneGeometry(w, h, 24, 10); g.translate(w / 2, -h / 2, 0); return g; }

// ---- Krujë castle -------------------------------------------------------------------------------------------------
export function makeCastle() {
  const grp = new THREE.Group(), R = 11.5, n = 9, y0 = CASTLE_Y - 2;
  const corners = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.2; return new THREE.Vector3(Math.sin(a) * R * (1 + 0.12 * Math.sin(i * 2.3)), y0, Math.cos(a) * R * (1 + 0.12 * Math.sin(i * 2.3))); });
  const merlonGeo = new THREE.BoxGeometry(0.7, 0.8, 0.8), merlons = [];
  corners.forEach((p, i) => {
    const q = corners[(i + 1) % n], len = p.distanceTo(q), mid = p.clone().add(q).multiplyScalar(0.5);
    const isGate = i === 0;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(len, 7, 1.4), MAT.stone); wall.position.copy(mid).setY(y0 + 3.5);
    wall.lookAt(q.x, y0 + 3.5, q.z); wall.rotateY(Math.PI / 2); wall.castShadow = wall.receiveShadow = true;
    if (!isGate) grp.add(wall);
    for (let k = 0.5; k < len; k += 1.4) { const m = new THREE.Vector3().lerpVectors(p, q, k / len); merlons.push(m.setY(y0 + 7.4)); }
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.3, 10, 14), MAT.stone); tower.position.copy(p).setY(y0 + 5); tower.castShadow = true; grp.add(tower);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.6, 14), MAT.roof); cap.position.copy(p).setY(y0 + 11.3); grp.add(cap);
  });
  const im = new THREE.InstancedMesh(merlonGeo, MAT.stone, merlons.length), m4 = new THREE.Matrix4();
  merlons.forEach((p, i) => { im.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)); }); im.castShadow = true; grp.add(im);
  // gate between corner 0 and 1, with two doors that open
  const g0 = corners[0], g1 = corners[1], gm = g0.clone().add(g1).multiplyScalar(0.5), glen = g0.distanceTo(g1);
  const gate = new THREE.Group(); gate.position.copy(gm).setY(y0); gate.lookAt(g1.x, y0, g1.z); gate.rotateY(Math.PI / 2); grp.add(gate);
  [-1, 1].forEach((s) => { const w = new THREE.Mesh(new THREE.BoxGeometry((glen - 3.4) / 2, 7, 1.4), MAT.stone); w.position.set(s * (glen / 4 + 0.85), 3.5, 0); w.castShadow = true; gate.add(w); });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 1.5), MAT.stone); lintel.position.set(0, 5.9, 0); gate.add(lintel);
  const doors = [-1, 1].map((s) => { const hinge = new THREE.Group(); hinge.position.set(s * 1.7, 0, 0.3); const d = new THREE.Mesh(new THREE.BoxGeometry(1.7, 4.8, 0.2), MAT.wood); d.position.set(-s * 0.85, 2.4, 0); hinge.add(d); gate.add(hinge); return hinge; });
  // keep with the flag pole, and a few houses inside
  const keep = new THREE.Mesh(new THREE.BoxGeometry(5, 16, 5), MAT.stone2); keep.position.set(-3, y0 + 8, -3); keep.castShadow = true; grp.add(keep);
  const kcap = new THREE.Mesh(new THREE.ConeGeometry(3.9, 3.4, 4), MAT.roof); kcap.rotation.y = Math.PI / 4; kcap.position.set(-3, y0 + 17.7, -3); grp.add(kcap);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 6, 6), MAT.wood); pole.position.set(-3, y0 + 22, -3); grp.add(pole);
  [[4, 0, 3.5, 3], [3, -5, 3, 4], [-5, 4, 4, 3]].forEach(([x, z, w, d]) => { const h = new THREE.Mesh(new THREE.BoxGeometry(w, 3.5, d), MAT.stone2); h.position.set(x, y0 + 1.75, z); h.castShadow = true; grp.add(h); const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.6, 4), MAT.roof); rf.rotation.y = Math.PI / 4; rf.position.set(x, y0 + 4.3, z); grp.add(rf); });
  grp.userData = { doors, flagTop: new THREE.Vector3(-3, y0 + 25, -3), gateOut: gm.clone().setY(y0).multiplyScalar(1.25), gateDir: gm.clone().setY(0).normalize() };
  return grp;
}

// ---- people, horses, riders ------------------------------------------------------------------------------------------
export function personGeo(spear = false, turban = false) {
  const parts = [new THREE.CapsuleGeometry(0.24, 0.85, 4, 8).translate(0, 0.75, 0), new THREE.SphereGeometry(0.16, 10, 8).translate(0, 1.55, 0)];
  if (spear) parts.push(new THREE.CylinderGeometry(0.025, 0.025, 3.2, 5).translate(0.32, 1.5, 0));
  if (turban) parts.push(new THREE.SphereGeometry(0.2, 10, 6).scale(1, 0.75, 1).translate(0, 1.68, 0));
  return mergeGeometries(parts.map((p) => p.toNonIndexed()));
}
export function horseGeo(rider = true) {
  const p = [
    new THREE.CapsuleGeometry(0.42, 1.3, 4, 10).rotateZ(Math.PI / 2).translate(0, 1.35, 0),
    new THREE.CylinderGeometry(0.2, 0.3, 0.95, 8).rotateZ(-0.75).translate(0.95, 1.85, 0),
    new THREE.BoxGeometry(0.62, 0.26, 0.26).rotateZ(-0.45).translate(1.38, 2.12, 0),
    new THREE.CylinderGeometry(0.06, 0.02, 0.9, 5).rotateZ(1.0).translate(-1.15, 1.25, 0),
  ];
  [[0.62, 0.2], [0.62, -0.2], [-0.62, 0.2], [-0.62, -0.2]].forEach(([x, z]) => p.push(new THREE.CylinderGeometry(0.08, 0.06, 1.2, 6).translate(x, 0.6, z)));
  if (rider) p.push(new THREE.CapsuleGeometry(0.22, 0.7, 4, 8).translate(0.05, 2.25, 0), new THREE.SphereGeometry(0.15, 8, 6).translate(0.08, 2.92, 0));
  return mergeGeometries(p.map((g) => g.toNonIndexed())).rotateY(-Math.PI / 2); // faces +z
}
/** The goat-crest helmet: steel dome, gold band, a small goat head with curved horns on top. */
export function makeHelmet() {
  const grp = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), MAT.steel); grp.add(dome);
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 10, 48), MAT.gold); band.rotation.x = Math.PI / 2; band.position.y = 0.06; grp.add(band);
  const band2 = band.clone(); band2.scale.setScalar(0.82); band2.position.y = 0.55; grp.add(band2);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 14), MAT.gold); head.scale.set(0.8, 0.9, 1.3); head.position.set(0, 1.18, 0.12); grp.add(head);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.36, 12), MAT.gold); snout.rotation.x = Math.PI / 2 - 0.4; snout.position.set(0, 1.12, 0.5); grp.add(snout);
  [-1, 1].forEach((s) => {
    const horn = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.065, 10, 24, Math.PI * 1.15), MAT.gold);
    horn.position.set(s * 0.17, 1.18, -0.2); horn.rotation.set(0, Math.PI / 2, 0.35); horn.scale.set(1, 1, 1); grp.add(horn);
  });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.3, 12), MAT.gold); neck.position.set(0, 0.95, 0); grp.add(neck);
  grp.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return grp;
}
/** Skanderbeg on horseback: separate legs to gallop, a waving cape, the helmet, an optional banner. */
export function makeHero(timeU) {
  const grp = new THREE.Group(), body = new THREE.Group(); grp.add(body);
  const horse = new THREE.Mesh(horseGeo(false), MAT.horse); horse.castShadow = true; body.add(horse);
  const rider = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.75, 4, 10), MAT.dark); rider.position.set(0, 2.3, -0.05); rider.castShadow = true; body.add(rider);
  const helmet = makeHelmet(); helmet.scale.setScalar(0.2); helmet.position.set(0, 2.98, -0.05); body.add(helmet);
  const capeGeo = new THREE.PlaneGeometry(1.0, 1.4, 10, 14); capeGeo.translate(0, -0.7, 0);
  const capeMat = MAT.cape.clone();
  capeMat.onBeforeCompile = (sh) => { sh.uniforms.uTime = timeU; sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n float k = -position.y; transformed.z -= k * 0.55 + sin(k * 3.0 - uTime * 8.0 + position.x * 2.0) * 0.12 * k;"); };
  const cape = new THREE.Mesh(capeGeo, capeMat); cape.position.set(0, 2.75, -0.28); cape.castShadow = true; body.add(cape);
  const banner = new THREE.Group(); banner.position.set(0.35, 2.0, 0.1); body.add(banner);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.2, 6), MAT.wood); pole.position.y = 2.1; banner.add(pole);
  const flag = new THREE.Mesh(flagGeometry(1.9, 1.3), waveMaterial(new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.7, emissive: 0x220000 }), timeU, 0.2));
  flag.position.set(0.02, 4.15, 0); flag.rotation.y = Math.PI / 2; banner.add(flag);
  grp.userData = { body, banner, cape, flag };
  return grp;
}
export function tentGeo() {
  return mergeGeometries([new THREE.ConeGeometry(2.2, 2.6, 10).translate(0, 1.3, 0).toNonIndexed(), new THREE.CylinderGeometry(2.2, 2.2, 0.9, 10, 1, true).translate(0, 0.45, 0).toNonIndexed()]);
}
export function makeCannon() {
  const grp = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 3.6, 16), new THREE.MeshStandardMaterial({ color: 0x4a3a22, metalness: 0.8, roughness: 0.4 }));
  barrel.rotation.x = Math.PI / 2 - 0.35; barrel.position.y = 1.1; grp.add(barrel);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 2.6), MAT.wood); bed.position.y = 0.45; grp.add(bed);
  [-0.75, 0.75].forEach((x) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.15, 14), MAT.wood); w.rotation.z = Math.PI / 2; w.position.set(x, 0.55, -0.5); grp.add(w); });
  grp.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  grp.userData.muzzle = new THREE.Vector3(0, 1.75, 1.7);
  return grp;
}
export function treeGeo() {
  return mergeGeometries([new THREE.ConeGeometry(1.7, 5.5, 7).translate(0, 4.2, 0).toNonIndexed(), new THREE.CylinderGeometry(0.18, 0.25, 1.6, 5).translate(0, 0.8, 0).toNonIndexed()]);
}
