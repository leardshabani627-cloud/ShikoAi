// Nature: tree-pine, tree-leafy, palm, rock, mountains (a backdrop ring), river. Base at y = 0.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { group, piece } from "./pieces.js";

const C = (rt, rb, h, s = 10) => new THREE.CylinderGeometry(rt, rb, h, s);
const BARK = "#5a3e28";

export function treePine(item, ctx) {
  const crown = mergeGeometries([[3.4, 5, 4.5], [2.7, 4.4, 7.6], [1.9, 3.8, 10.4]].map(([r, h, y]) => new THREE.ConeGeometry(r, h, 9).translate(0, y, 0).toNonIndexed()));
  return group(piece(C(0.3, 0.45, 3, 7), ctx.mat(item.accent ?? BARK), 0, 1.5), piece(crown, ctx.mat(item.color ?? "#2f5a34")));
}

export function treeLeafy(item, ctx) {
  const crown = mergeGeometries([[0, 6.2, 0, 2.8], [1.6, 5.4, 0.6, 2], [-1.4, 5.6, -0.5, 2.1], [0.3, 7.6, -0.4, 1.8]]
    .map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z)));
  return group(piece(C(0.35, 0.5, 4.6, 7), ctx.mat(item.accent ?? BARK), 0, 2.3), piece(crown, ctx.mat(item.color ?? "#4c7a34")));
}

export function palm(item, ctx) {
  const trunk = mergeGeometries([0, 1, 2, 3, 4].map((i) => C(0.28 - i * 0.03, 0.32 - i * 0.03, 2.3, 7).rotateZ(-0.08 * i).translate(0.2 * i * i * 0.3, 1.1 + i * 2.2, 0).toNonIndexed()));
  const top = [0.8, 11.6, 0];
  const leaves = mergeGeometries(Array.from({ length: 8 }, (_, i) =>
    new THREE.ConeGeometry(0.7, 5, 4).scale(1, 1, 0.25).translate(0, 2.5, 0).rotateZ(1.9).rotateY((i * Math.PI) / 4).translate(...top).toNonIndexed()));
  return group(piece(trunk, ctx.mat(item.accent ?? "#8a6a48")), piece(leaves, ctx.mat(item.color ?? "#3f7a3a")));
}

export function rock(item, ctx) {
  const geo = new THREE.DodecahedronGeometry(2, 0).scale(1.3, 0.75, 1).translate(0, 1.1, 0);
  return group(piece(geo, ctx.mat(item.color ?? "#7a746c"), 0, 0, 0, ctx.rng() * Math.PI));
}

/** A ring of peaks far around the item's spot (snow caps in `accent`): a horizon, not a camera target. */
export function mountains(item, ctx) {
  const peaks = [], caps = [];
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * Math.PI * 2 + ctx.rng() * 0.2, r = 560 + ctx.rng() * 160, h = 80 + ctx.rng() * 110, w = 90 + ctx.rng() * 60;
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    peaks.push(new THREE.ConeGeometry(w, h, 7).translate(x, h / 2 - 4, z).toNonIndexed());
    caps.push(new THREE.ConeGeometry(w * 0.26, h * 0.26, 7).translate(x, h - 4 - h * 0.13 + 0.3, z).toNonIndexed());
  }
  const g = group(piece(mergeGeometries(peaks), ctx.mat(item.color ?? "#5e6672")), piece(mergeGeometries(caps), ctx.mat(item.accent ?? "#f2f4f6")));
  g.userData.backdrop = true;
  return g;
}

/** A river 18 m wide running along z through the item's spot, with a gentle bend. */
export function river(item) {
  const geo = new THREE.PlaneGeometry(18, 320, 1, 64).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i += 1) p.setX(i, p.getX(i) + Math.sin(p.getZ(i) * 0.02) * 14);
  geo.computeVertexNormals();
  const water = new THREE.MeshStandardMaterial({ color: item.color ?? "#2c6a8f", roughness: 0.08, metalness: 0.4 });
  const mesh = piece(geo, water, 0, 0.08); mesh.receiveShadow = true;
  return group(mesh);
}
