// Particles and weather: smoke and dust, fire, torches, birds, snow, rain and mist. Emitters are
// {p, spread, rate, size, color, rise, op}; sprites cycle through them deterministically from t.
import * as THREE from "three";
import { rng } from "../assets/vendor/mf-three.js";
import { glowTex, smokeTex } from "./props.js";
import { scene, camera, fireL, V, CLIFF } from "./world.js";

const r = rng("shikoai-fx");
const sprites = (n, mat) => Array.from({ length: n }, () => { const s = new THREE.Sprite(mat()); s.visible = false; scene.add(s); return s; });
const smoke = sprites(170, () => new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false }));
const fires = sprites(170, () => new THREE.SpriteMaterial({ map: glowTex, color: 0xff8a2a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
const torchGeo = new THREE.BufferGeometry(); torchGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(600 * 3), 3));
const torches = new THREE.Points(torchGeo, new THREE.PointsMaterial({ map: glowTex, color: 0xffa040, size: 1.6, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
torches.frustumCulled = false; scene.add(torches);
const birds = Array.from({ length: 22 }, () => {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.6, 0.15, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.15, 0], 3));
  const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x140c0a })); l.userData = { a: r() * 6, h: r(), s: 0.6 + r() * 0.6 }; scene.add(l); return l;
});
const WX = 2600, wxSeed = Array.from({ length: WX }, () => [(r() - 0.5) * 60, r() * 40, (r() - 0.5) * 60, r()]);
const wxGeo = new THREE.BufferGeometry(); wxGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(WX * 6), 3));
const snow = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glowTex, color: 0xffffff, size: 0.22, transparent: true, depthWrite: false }));
snow.frustumCulled = false; snow.geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(WX * 3), 3)); scene.add(snow);
const rain = new THREE.LineSegments(wxGeo, new THREE.LineBasicMaterial({ color: 0xa8b4c8, transparent: true, opacity: 0.35 })); rain.frustumCulled = false; scene.add(rain);
const mist = Array.from({ length: 46 }, () => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0xe8ecf0, transparent: true, depthWrite: false }));
  const a = r() * 6.28, d = 20 + r() * 70; s.position.set(Math.sin(a) * d, 6 + r() * 20, Math.cos(a) * d + 10); s.scale.setScalar(40 + r() * 30); s.userData.ph = r(); scene.add(s); return s;
});

function emit(pool, emitters, t, additive = false) {
  pool.forEach((s, k) => {
    if (!emitters.length) { s.visible = false; return; }
    const em = emitters[k % emitters.length], ph = (t * (em.rate || 0.3) + k * 0.6180339) % 1, j = k * 7.31;
    s.visible = true;
    s.position.set(em.p.x + Math.sin(j) * em.spread, em.p.y + (em.rise ?? 4) * ph + Math.cos(j * 1.3) * (em.spread * 0.15), em.p.z + Math.cos(j) * em.spread);
    s.scale.setScalar((em.size || 6) * (additive ? 0.7 + 0.3 * Math.sin(t * 13 + j) : 0.45 + ph));
    s.material.color.setHex(em.color ?? 0xbdb4a8);
    s.material.opacity = (em.op ?? 0.55) * (additive ? 0.8 + 0.2 * Math.sin(t * 17 + j) : Math.sin(Math.PI * ph));
  });
}
export function setTorches(list) {
  const a = torchGeo.attributes.position.array;
  for (let i = 0; i < 600; i += 1) a.set(i < list.length ? [list[i].x, list[i].y, list[i].z] : [0, -999, 0], i * 3);
  torchGeo.attributes.position.needsUpdate = true; torches.visible = list.length > 0;
}
function precipitation(t, showSnow, showRain) {
  const cp = camera.position, sa = snow.geometry.attributes.position.array, ra = wxGeo.attributes.position.array;
  snow.visible = showSnow; rain.visible = showRain;
  for (let i = 0; i < WX; i += 1) {
    const [x, y0, z, ph] = wxSeed[i];
    if (showSnow) { const y = ((y0 - t * (1.6 + ph)) % 40 + 40) % 40; sa.set([cp.x + x + Math.sin(t + ph * 6), cp.y - 15 + y, cp.z + z], i * 3); }
    if (showRain) { const y = ((y0 - t * 30) % 40 + 40) % 40, X = cp.x + x, Y = cp.y - 15 + y, Z = cp.z + z; ra.set([X, Y, Z, X + 0.15, Y + 1.1, Z], i * 6); }
  }
  snow.geometry.attributes.position.needsUpdate = true; wxGeo.attributes.position.needsUpdate = true;
}
/** Applies one frame of effects. `flags` come from the set; `mood` may add snow or rain. */
export function applyEffects(t, mood, flags) {
  emit(smoke, [...(flags.smoke || []), ...(flags.dust || [])], t);
  emit(fires, flags.fire || [], t, true);
  const fl = flags.fire || [];
  fireL.forEach((l, k) => { const f = fl[k * 5]; l.intensity = f ? 30 + 8 * Math.sin(t * 15 + k) : 0; if (f) l.position.copy(f.p).add(V(0, 2, 0)); });
  precipitation(t, !!(mood.snow || flags.snow), !!(mood.rain || flags.rain));
  birds.forEach((b, k) => {
    b.visible = !!flags.birds; if (!b.visible) return;
    const { a, h, s } = b.userData, c = flags.birdsAt || CLIFF();
    b.position.set(c.x + 30 + Math.sin(a + t * 0.25) * 40, c.y + 18 + h * 14 + Math.sin(t * 2 + k) * 0.5, c.z - 30 + Math.cos(a + t * 0.25) * 30);
    b.scale.set(s, s * (0.6 + 0.4 * Math.sin(t * 9 + k)), s); b.lookAt(camera.position);
  });
  mist.forEach((ms) => { ms.visible = !!(flags.mist || mood.mist); ms.material.opacity = 0.32 + 0.1 * Math.sin(t * 0.5 + ms.userData.ph * 6); });
}
