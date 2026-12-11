// Black with drifting embers: the stage for a big word, a number or a held "WAIT." beat.
import * as THREE from "three";
import { rng } from "../assets/vendor/mf-three.js";
import { glowTex } from "../engine/props.js";

const r = rng("shikoai-void");
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1080 / 1920, 0.1, 200);
const N = 220, seeds = Array.from({ length: N }, () => [(r() - 0.5) * 18, r() * 30, -6 - r() * 20, 0.4 + r() * 0.8, r() * 6.28]);
const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
const embers = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex, color: 0xff7a2a, size: 0.35, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
embers.frustumCulled = false; scene.add(embers);

export default {
  /** Draws the void itself and returns true: the shared world is not drawn for this set. */
  draw(renderer, t, u, shot) {
    const a = geo.attributes.position.array, show = shot.actors.includes("embers");
    for (let i = 0; i < N; i += 1) {
      const [x, y0, z, sp, ph] = seeds[i], y = ((y0 + t * sp) % 30) - 15;
      a.set(show ? [x + Math.sin(t * 0.7 + ph) * 0.6, y, z] : [0, -999, 0], i * 3);
    }
    geo.attributes.position.needsUpdate = true;
    camera.position.set(0, 0, 4 - 2 * u); camera.lookAt(0, 0, -20);
    renderer.toneMappingExposure = 1; renderer.setClearColor(0x000000, 1);
    renderer.render(scene, camera);
    return true;
  },
  cameras: { push: () => null },
};
