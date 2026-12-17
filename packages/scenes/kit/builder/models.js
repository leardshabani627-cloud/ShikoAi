// Real 3D models (CC0 packs by Kenney, kit/models/) in built places. All files a video uses are loaded before the
// first frame (window.MODELS lists them); each look is centred, its base on y = 0, turned to face +z and scaled to
// real metres. A repeat of a still model shares one draw per material and look; each animated person has its own
// skeleton and plays its action's clip at the shot's local time, so every frame stays a function of time.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { layout, placeObject, instancedLook } from "./items.js";

const DEG = Math.PI / 180;
/** Action → the clip name in the Mini Characters pack; falling and jumping play once and hold. */
const CLIPS = { idle: "idle", walk: "walk", run: "sprint", sit: "sit", jump: "jump", crouch: "crouch", drive: "drive", nod: "emote-yes", reach: "interact-right", fight: "attack-melee-right", fall: "die" };
const ONCE = new Set(["fall", "jump"]);

THREE.Cache.enabled = true; // every copy of a look shares its texture download

/** A loaded look as a unit-size group: centred on x/z, base on y = 0, facing +z, scaled to metres. */
function normalise(gltf, model) {
  const inner = gltf.scene, outer = new THREE.Group();
  inner.rotation.y = (model.turn ?? 0) * DEG;
  outer.add(inner); outer.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner), centre = box.getCenter(new THREE.Vector3());
  inner.position.set(-centre.x, -box.min.y, -centre.z);
  outer.scale.setScalar(model.scale);
  outer.traverse((node) => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; node.frustumCulled = false; } });
  return { object: outer, animations: gltf.animations };
}

const copiesOf = (item) => item.repeat?.count ?? 1;

/** How many people of each animated model the places need (each one is parsed on its own). */
function peopleNeeded(places, catalogue) {
  const needed = {};
  for (const place of places) for (const item of place.items) {
    if (item.kind === "model" && catalogue[item.name]?.animated) needed[item.name] = (needed[item.name] ?? 0) + copiesOf(item);
  }
  return needed;
}

/**
 * Loads every look the places use. Returns `{ ready, looks }`: `ready` resolves when all are parsed; `looks` maps a
 * model name to its still looks (cloned per item) or, for animated people, a queue of ready copies in use order.
 */
export function loadModels(places = [], catalogue = {}) {
  const loader = new GLTFLoader(), looks = {};
  const fetchFile = (file) => fetch(`models/${file}`).then((res) => { if (!res.ok) throw new Error(`model ${file}: ${res.status}`); return res.arrayBuffer(); });
  const parse = (buffer, file) => new Promise((ok, fail) => loader.parse(buffer, `models/${file.split("/")[0]}/`, ok, fail));
  const needed = peopleNeeded(places, catalogue);
  const used = new Set(places.flatMap((place) => place.items.filter((item) => item.kind === "model" && catalogue[item.name]).map((item) => item.name)));
  const jobs = [...used].map(async (name) => {
    const model = catalogue[name], buffers = await Promise.all(model.files.map(fetchFile));
    if (!model.animated) { looks[name] = { still: await Promise.all(buffers.map(async (b, i) => normalise(await parse(b, model.files[i]), model))) }; return; }
    const people = [];
    for (let k = 0; k < (needed[name] ?? 0); k += 1) people.push(normalise(await parse(buffers[k % buffers.length], model.files[k % buffers.length]), model));
    looks[name] = { people };
  });
  return { ready: Promise.all(jobs), looks };
}

/** One person: its look placed at `tr`, with a mixer playing the item's action. */
function person(look, action, tr) {
  const holder = new THREE.Group(); holder.add(look.object); placeObject(holder, tr);
  const mixer = new THREE.AnimationMixer(look.object);
  const clip = look.animations.find((c) => c.name === CLIPS[action ?? "idle"]) ?? look.animations.find((c) => c.name === "idle");
  if (clip) {
    const play = mixer.clipAction(clip);
    if (ONCE.has(action)) { play.setLoop(THREE.LoopOnce, 1); play.clampWhenFinished = true; }
    play.play();
  }
  return { holder, mixer };
}

/** A transform for each copy of the item: its layout when repeated, else the item's own place. */
function transformsOf(item, ctx, heightAt) {
  if (!item.repeat) return [{ x: item.x, y: heightAt(item.x, item.z) + item.y, z: item.z, rot: item.rotate * DEG, scale: item.scale, sy: 1 }];
  return layout(item, ctx.rng).map((tr) => ({ ...tr, sy: 1, y: heightAt(tr.x, tr.z) + item.y }));
}

function buildPeople(item, ctx, heightAt, queue) {
  const transforms = transformsOf(item, ctx, heightAt), mixers = [];
  if (!item.repeat) {
    const look = queue.shift();
    if (!look) return { object: new THREE.Group(), transforms, instanced: false, backdrop: false };
    const { holder, mixer } = person(look, item.action, transforms[0]);
    return { object: holder, transforms, instanced: false, people: true, mixers: [mixer], backdrop: false };
  }
  const object = new THREE.Group();
  for (const tr of transforms) {
    const look = queue.shift();
    if (!look) break;
    const { holder, mixer } = person(look, item.action, tr);
    object.add(holder); mixers.push(mixer);
  }
  return { object, transforms, instanced: true, people: true, mixers, backdrop: false };
}

/** A still model: one clone for a single item; for a repeat, one instanced group per look, mixed across the copies. */
function buildStill(item, ctx, heightAt, still) {
  const transforms = transformsOf(item, ctx, heightAt);
  if (!item.repeat) {
    const pick = Math.abs(Math.round(item.x * 7 + item.z * 13)) % still.length;
    const object = new THREE.Group(); object.add(still[pick].object.clone()); placeObject(object, transforms[0]);
    return { object, transforms, instanced: false, backdrop: false };
  }
  const object = new THREE.Group();
  still.forEach((look, v) => {
    const indices = transforms.map((_, i) => i).filter((i) => (i * 5 + 3) % still.length === v);
    if (indices.length > 0) for (const mesh of instancedLook(look.object, indices.map((i) => transforms[i]), indices)) object.add(mesh);
  });
  return { object, transforms, instanced: true, backdrop: false };
}

/** Builds a model item like buildItem does for parts; an unknown or unloaded model becomes an empty group. */
export function buildModelItem(item, ctx, heightAt) {
  const look = ctx.models?.[item.name];
  if (look?.people) return buildPeople(item, ctx, heightAt, look.people);
  if (look?.still?.length) return buildStill(item, ctx, heightAt, look.still);
  return { object: new THREE.Group(), transforms: transformsOf(item, ctx, heightAt), instanced: false, backdrop: false };
}

/** Plays every person of a built item at the shot's local time, each a little out of step with the others. */
export function animatePeople(entry, local) {
  entry.mixers?.forEach((mixer, i) => mixer.setTime(local + i * 0.37));
}
