// The light of a shot: sky colours, fog, sun and fill light, exposure, and weather. One per mood in core's MOODS.
import * as THREE from "three";
import { renderer, scene, skyU, sun, hemi, flashL, V } from "./world.js";

const C = (h) => new THREE.Color(h);
const M = (top, hor, fog, near, far, sunC, sunI, dir, hemiS, hemiG, hemiI, exp, extra = {}) => ({ top: C(top), hor: C(hor), fog: C(fog), near, far, sun: C(sunC), sunI, dir, hemiS: C(hemiS), hemiG: C(hemiG), hemiI, exp, ...extra });
export const MOODS = {
  sunset: M(0x2a2a52, 0xff8a3c, 0xd87a50, 60, 420, 0xffa060, 3.2, [-1, 0.2, -0.3], 0x7a6a8a, 0x3a2418, 0.6, 1.05),
  haze: M(0x6a7c92, 0xe8c69a, 0xcdb79a, 40, 360, 0xffe0b0, 2.6, [-0.5, 0.5, -0.4], 0xc8c8d0, 0x5a5040, 0.9, 1.0),
  fog: M(0x7c8ea6, 0xd8dde2, 0xc4ccd4, 12, 170, 0xfff0d8, 1.8, [0.6, 0.35, 0.5], 0xd0d8e0, 0x4a5048, 1.1, 1.05, { mist: 1 }),
  day: M(0x3f7cc8, 0xd8ecf8, 0xbcd4e4, 70, 450, 0xfff6e0, 3.4, [0.3, 0.8, 0.4], 0xc8dcf4, 0x506a38, 1.05, 1.0),
  battle: M(0x5a4a42, 0xd8863a, 0xa86a42, 14, 160, 0xffb070, 2.2, [-0.6, 0.3, 0.6], 0xb09080, 0x3a2a20, 0.8, 1.05),
  night: M(0x050a18, 0x22304e, 0x141e34, 40, 300, 0x9ab0e8, 1.5, [-0.4, 0.8, 0.3], 0x4a5a88, 0x0c0e14, 0.75, 1.25, { stars: 1 }),
  dawn: M(0x3a5a8c, 0xffb27a, 0xe0a888, 50, 360, 0xffc890, 3.0, [0.9, 0.18, 0.4], 0xb8c0dc, 0x4a3a30, 0.9, 1.05),
  storm: M(0x1c222c, 0x4c5462, 0x3a424e, 25, 230, 0xaab4c8, 1.2, [-0.3, 0.7, 0.5], 0x5a6474, 0x1a1c20, 0.6, 1.1, { rain: 1 }),
  gold: M(0x4a6aa0, 0xffcf8a, 0xe8c09a, 70, 420, 0xffd8a0, 3.4, [0.7, 0.3, 0.6], 0xd0d4e8, 0x5a4a38, 1.0, 1.05),
  winter: M(0x7a8a9e, 0xd8dee6, 0xc8d0d8, 20, 200, 0xe8eef8, 1.6, [0.5, 0.4, 0.6], 0xd8e0ec, 0x8a90a0, 1.2, 1.1, { snow: 1 }),
  space: M(0x000004, 0x04050c, 0x000000, 900, 3000, 0xffffff, 3.6, [-0.6, 0.4, 0.5], 0x30406a, 0x000000, 0.35, 1.15, { stars: 1.6 }),
  studio: M(0x141418, 0x2a2a32, 0x1c1c22, 90, 520, 0xffffff, 2.6, [0.4, 0.9, 0.6], 0xd8d8e8, 0x303034, 1.0, 1.05),
  neon: M(0x08031c, 0x3a0a5a, 0x1a0830, 50, 340, 0xff5ad8, 1.3, [-0.5, 0.5, 0.4], 0x5a3ab0, 0x0a0a20, 0.9, 1.3, { stars: 0.5 }),
  noon: M(0x2a6ad8, 0xcfe6ff, 0xc8dcf0, 100, 560, 0xffffff, 3.8, [0.2, 1.0, 0.3], 0xd8e8ff, 0x6a6a50, 1.1, 1.0),
};

/** A flash that decays after each hit time (booms), and a flicker after thunder. */
export const decay = (t, hits, tau = 0.18) => (hits || []).reduce((m, f) => (t >= f ? Math.max(m, Math.exp(-(t - f) / tau)) : m), 0);
export const flicker = (t, hits) => (hits || []).reduce((m, f) => (t >= f && t < f + 0.5 ? Math.max(m, (Math.sin((t - f) * 40) > 0 ? 1 : 0.3) * Math.exp(-(t - f) / 0.2)) : m), 0);

/**
 * Sets sky, fog, sun (aimed at `focus`) and exposure for one frame. `boom` lights a flash near `flashAt`.
 * Fog starts past 60% of the camera's distance to the focus, so a far aerial shot never drowns its subject.
 */
export function applyMood(m, focus, { thunder = 0, boom = 0, flashAt = V(0, 10, 62), camPos } = {}) {
  skyU.top.value.copy(m.top); skyU.hor.value.copy(m.hor); skyU.sunCol.value.copy(m.sun); skyU.sunDir.value.set(...m.dir); skyU.stars.value = m.stars || 0; skyU.flash.value = thunder * 0.7;
  scene.fog.color.copy(m.fog); const dist = camPos ? camPos.distanceTo(focus) : 0; scene.fog.near = Math.max(m.near, dist * 0.6); scene.fog.far = Math.max(m.far, dist * 2.4);
  sun.color.copy(m.sun); sun.intensity = m.sunI; hemi.color.copy(m.hemiS); hemi.groundColor.copy(m.hemiG); hemi.intensity = m.hemiI + thunder * 2;
  const d = V(...m.dir).normalize(); sun.position.copy(focus).addScaledVector(d, 150); sun.target.position.copy(focus);
  renderer.toneMappingExposure = m.exp; flashL.intensity = boom * 900; flashL.position.copy(flashAt);
}
