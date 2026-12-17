// One item of a built place → three.js objects. A part comes from the library, a shape from primitives.js.
// A repeated item (scatter, row, ring, grid) becomes instanced meshes: one per material of its prototype.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mat, shapeMesh } from "./primitives.js";

const DEG = Math.PI / 180;

/** The positions of a repeated item around its (x, z): seeded, so every render lays it out the same way. */
export function layout(item, rng) {
  const { pattern, count, spread } = item.repeat, rot = item.rotate * DEG, out = [];
  const side = Math.ceil(Math.sqrt(count)), cell = spread / side;
  for (let i = 0; i < count; i += 1) {
    let dx = 0, dz = 0, turn = rot;
    if (pattern === "scatter") { const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * spread / 2; dx = Math.cos(a) * r; dz = Math.sin(a) * r; turn = rng() * Math.PI * 2; }
    if (pattern === "row") { const k = count === 1 ? 0 : i / (count - 1) - 0.5; dx = Math.cos(rot) * k * spread; dz = -Math.sin(rot) * k * spread; }
    if (pattern === "ring") { const a = (i / count) * Math.PI * 2; dx = Math.sin(a) * spread / 2; dz = Math.cos(a) * spread / 2; turn = a + Math.PI; }
    if (pattern === "grid") { dx = ((i % side) - (side - 1) / 2) * cell; dz = (Math.floor(i / side) - (side - 1) / 2) * cell; }
    const vary = pattern === "ring" || pattern === "row" ? 1 : 0.75 + rng() * 0.5;
    out.push({ x: item.x + dx, z: item.z + dz, rot: turn, scale: item.scale * vary, sy: pattern === "scatter" || pattern === "grid" ? 0.7 + rng() * 0.7 : 1 });
  }
  return out;
}

/** The prototype's meshes merged per material, so a repeat costs one draw call per material. */
function mergedByMaterial(prototype) {
  prototype.updateMatrixWorld(true);
  const groups = new Map();
  prototype.traverse((node) => {
    if (!node.isMesh) return;
    let geo = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    for (const name of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(name)) geo.deleteAttribute(name);
    if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    geo = geo.applyMatrix4(node.matrixWorld);
    const list = groups.get(node.material) ?? []; list.push(geo); groups.set(node.material, list);
  });
  return [...groups].map(([material, geos]) => ({ material, geometry: mergeGeometries(geos) }));
}

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), tiltAxis = new THREE.Vector3(0, 0, 1);
/** Writes one instance's matrix from a transform `{ x, y, z, rot, scale, sy, tilt }`. */
export function setInstance(mesh, i, tr) {
  q.setFromAxisAngle(up, tr.rot); if (tr.tilt) q.multiply(new THREE.Quaternion().setFromAxisAngle(tiltAxis, tr.tilt));
  m4.compose(new THREE.Vector3(tr.x, tr.y, tr.z), q, new THREE.Vector3(tr.scale, tr.scale * (tr.sy ?? 1), tr.scale));
  mesh.setMatrixAt(i, m4);
}

/** One instanced mesh per material of the prototype; `indices` says which of the item's transforms each copy is. */
export function instancedLook(prototype, transforms, indices) {
  return mergedByMaterial(prototype).map(({ material, geometry }) => {
    const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
    transforms.forEach((tr, i) => setInstance(mesh, i, tr));
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.computeBoundingBox(); mesh.computeBoundingSphere();
    if (indices) mesh.userData.indices = indices;
    return mesh;
  });
}

function instanced(prototype, transforms) {
  const group = new THREE.Group();
  for (const mesh of instancedLook(prototype, transforms)) group.add(mesh);
  return group;
}

function prototypeOf(item, ctx, parts) {
  if (item.kind === "shape") return shapeMesh(item.name, item.size, mat(item.color, item.finish));
  const make = parts[item.name] ?? parts.building;
  return make(item, ctx);
}

/**
 * Builds an item: `object` (added to the scene), `transforms` (one per instance, or one for a single item),
 * `instanced` (whether `object` holds instanced meshes), and `backdrop` (mountains: not a camera target).
 */
export function buildItem(item, ctx, parts, heightAt) {
  const prototype = prototypeOf(item, ctx, parts);
  const backdrop = Boolean(prototype.userData.backdrop);
  if (item.repeat) {
    const transforms = layout(item, ctx.rng).map((tr) => ({ ...tr, y: heightAt(tr.x, tr.z) + item.y }));
    return { object: instanced(prototype, transforms), transforms, instanced: true, backdrop };
  }
  const tr = { x: item.x, y: heightAt(item.x, item.z) + item.y, z: item.z, rot: item.rotate * DEG, scale: item.scale, sy: 1 };
  const object = new THREE.Group(); object.add(prototype);
  object.traverse((node) => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; } });
  placeObject(object, tr);
  return { object, transforms: [tr], instanced: false, backdrop };
}

/** Puts a single item's group where a transform says. */
export function placeObject(object, tr) {
  object.position.set(tr.x, tr.y, tr.z); object.rotation.set(0, tr.rot, tr.tilt ?? 0); object.scale.set(tr.scale, tr.scale * (tr.sy ?? 1), tr.scale);
}
