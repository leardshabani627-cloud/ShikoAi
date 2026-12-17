// A place Gemini designed, built into its own three.js scene on first draw (after the fonts are ready, so signs
// use the kit's fonts). Each frame: the mood's light, the items' motions, and the shot's camera move.
import * as THREE from "three";
import { environment, rng } from "../assets/vendor/mf-three.js";
import { MOODS } from "../engine/moods.js";
import { skyDome, skyUniforms } from "../engine/sky.js";
import { cameraMove } from "./camera-moves.js";
import { makeGround } from "./ground.js";
import { buildItem } from "./items.js";
import { animatePeople, buildModelItem } from "./models.js";
import { applyMotion } from "./motions.js";
import { mat, textPanel, textTexture } from "./primitives.js";

const FOV = 40, ASPECT = 1080 / 1920;
const HALF_V = Math.tan((FOV * Math.PI) / 360), HALF_H = HALF_V * ASPECT;

/**
 * How far away the camera must be for a box to fill the 9:16 frame. `width` is the share of its width that must
 * show: all of it for text, 60% otherwise (a wide thing seen whole in a vertical frame would be tiny).
 */
function fitOf(box, width = 0.6) {
  const size = box.getSize(new THREE.Vector3()), across = Math.max(size.x, size.z);
  return Math.max((width * across) / 2 / HALF_H, size.y / 2 / HALF_V) + across / 2;
}

function lights(scene, span) {
  const sun = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
  const e = Math.min(220, Math.max(50, span * 1.2));
  Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: 900 });
  scene.add(sun, sun.target, hemi);
  return { sun, hemi };
}

function assemble(place, parts, models, renderer) {
  const scene = new THREE.Scene(), sky = skyUniforms();
  environment(renderer, scene, 0.45); // so metal and glass reflect something instead of rendering black
  scene.add(skyDome(sky, 2500)); scene.fog = new THREE.Fog(0, 100, 600);
  const camera = new THREE.PerspectiveCamera(FOV, ASPECT, 0.1, 5000);
  const { mesh, heightAt } = makeGround(place.ground);
  if (mesh) scene.add(mesh);
  const ctx = { rng: rng(`shikoai-${place.id}`), mat, text: textTexture, panel: textPanel, models };
  const items = place.items.map((item) => {
    const built = item.kind === "model" ? buildModelItem(item, ctx, heightAt) : buildItem(item, ctx, parts, heightAt);
    scene.add(built.object);
    const box = new THREE.Box3().setFromObject(built.object);
    return { item, ...built, box, sphere: box.getBoundingSphere(new THREE.Sphere()) };
  });
  const box = new THREE.Box3();
  for (const entry of items) if (!entry.backdrop) box.union(entry.box);
  if (box.isEmpty()) box.set(new THREE.Vector3(-20, 0, -20), new THREE.Vector3(20, 10, 20));
  const span = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
  return { scene, camera, sky, heightAt, items, box, center: box.getBoundingSphere(new THREE.Sphere()), ...lights(scene, span) };
}

/** The target sphere of a shot: the item named in `options.target` (moved with it), else the whole place. */
function targetOf(built, shot, offsets) {
  const index = built.items.findIndex((entry) => entry.item.id && entry.item.id === shot.options.target);
  if (index < 0) return { center: built.center.center.toArray(), radius: Math.min(built.center.radius, 160), fit: Math.min(fitOf(built.box), 260) };
  const { sphere, box } = built.items[index], d = offsets[index];
  return { center: [sphere.center.x + d[0], sphere.center.y + d[1], sphere.center.z + d[2]], radius: Math.max(2, sphere.radius), fit: fitOf(box, built.items[index].item.text ? 1 : 0.6) };
}

/** Pushes the camera out of any single item it would sit inside, and above the ground. */
function clear(built, pos, target) {
  const p = new THREE.Vector3(...pos);
  for (const entry of built.items) {
    if (entry.instanced || entry.backdrop) continue;
    const s = entry.sphere, d = p.distanceTo(s.center), keep = s.radius * 1.05;
    if (d < keep && s.radius < target.radius * 3) p.sub(s.center).setLength(keep).add(s.center);
  }
  p.y = Math.max(p.y, built.heightAt(p.x, p.z) + 1.2);
  return p;
}

function light(built, renderer, mood, focus, camPos) {
  const { sky, scene, sun, hemi } = built;
  sky.top.value.copy(mood.top); sky.hor.value.copy(mood.hor); sky.sunCol.value.copy(mood.sun); sky.sunDir.value.set(...mood.dir); sky.stars.value = mood.stars || 0;
  const dist = camPos.distanceTo(focus);
  scene.fog.color.copy(mood.fog); scene.fog.near = Math.max(mood.near, dist * 0.6); scene.fog.far = Math.max(mood.far, dist * 2.6);
  sun.color.copy(mood.sun); sun.intensity = mood.sunI; sun.position.copy(focus).addScaledVector(new THREE.Vector3(...mood.dir).normalize(), 300); sun.target.position.copy(focus);
  hemi.color.copy(mood.hemiS); hemi.groundColor.copy(mood.hemiG); hemi.intensity = mood.hemiI;
  renderer.toneMappingExposure = mood.exp; renderer.setClearColor(0x000000, 1);
}

/** A built place as a kit set: `draw` renders the shot and returns true (the medieval world is not drawn). `models` are the loaded looks. */
export function buildPlace(place, parts, models = {}) {
  let built = null;
  return {
    cameras: {},
    draw(renderer, t, u, shot) {
      built ??= assemble(place, parts, models, renderer);
      // Motions restart with each shot, so a launch or a drive is seen from its start in every cut.
      const local = Math.max(0, t - (shot.t ?? 0));
      const offsets = built.items.map((entry) => applyMotion(entry, entry.item.motion, local));
      for (const entry of built.items) animatePeople(entry, local);
      const target = targetOf(built, shot, offsets);
      const move = cameraMove(shot.camera, target, { min: built.box.min.toArray(), max: built.box.max.toArray() }, u);
      const pos = clear(built, move.pos, target), look = new THREE.Vector3(...move.look);
      built.camera.position.copy(pos); built.camera.lookAt(look);
      light(built, renderer, MOODS[shot.mood] ?? MOODS[place.sky] ?? MOODS.day, look, pos);
      renderer.render(built.scene, built.camera);
      return true;
    },
  };
}
