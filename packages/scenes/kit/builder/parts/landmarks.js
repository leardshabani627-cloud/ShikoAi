// Landmarks: dome, column, temple, arch, pyramid, monument, statue, castle. Base at y = 0, front toward +z.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CASTLE_Y, makeCastle } from "../../engine/props.js";
import { group, piece } from "./pieces.js";

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = (rt, rb, h, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s);
const STONE = "#ece6da";

export function dome(item, ctx) {
  const wall = ctx.mat(item.color ?? "#e8e0d0"), cap = item.accent ? ctx.mat(item.accent, "metal") : wall;
  return group(
    piece(C(12, 12, 10, 32), wall, 0, 5), piece(C(10.5, 10.5, 1, 32), wall, 0, 10.5),
    piece(new THREE.SphereGeometry(10, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), cap, 0, 11),
    piece(C(1.4, 1.6, 3, 12), wall, 0, 22.5), piece(new THREE.ConeGeometry(1.5, 2.5, 12), cap, 0, 25.2),
  );
}

/** A fluted column shaft with base and capital, `h` metres tall, merged into one geometry. */
function columnGeo(h = 12, r = 0.9) {
  return mergeGeometries([
    B(r * 2.6, 0.6, r * 2.6).translate(0, 0.3, 0), C(r * 0.88, r, h, 16).translate(0, 0.6 + h / 2, 0),
    B(r * 2.6, 0.7, r * 2.6).translate(0, h + 0.95, 0),
  ].map((g) => g.toNonIndexed()));
}

export function column(item, ctx) {
  return group(piece(columnGeo(), ctx.mat(item.color ?? STONE)));
}

export function temple(item, ctx) {
  const stone = ctx.mat(item.color ?? STONE), roof = ctx.mat(item.accent ?? "#d8cfbd");
  const steps = [0, 1, 2].map((i) => piece(B(32 - i * 2, 1, 20 - i * 2), stone, 0, 0.5 + i, 0));
  const spots = [];
  for (let i = 0; i < 8; i += 1) spots.push([-12.6 + i * 3.6, 7.2], [-12.6 + i * 3.6, -7.2]);
  for (let i = 1; i < 4; i += 1) spots.push([-12.6, -7.2 + i * 3.6], [12.6, -7.2 + i * 3.6]);
  const shafts = mergeGeometries(spots.map(([x, z]) => columnGeo(10, 0.75).translate(x, 3, z)));
  const pediment = C(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(28, 2.13, 10.1);
  const body = group(steps, piece(shafts, stone), piece(B(28, 1.6, 17), stone, 0, 15.3), piece(pediment, roof, 0, 17.2));
  body.rotation.y = Math.PI / 2; // the pediment faces the front
  return body;
}

export function arch(item, ctx) {
  const stone = ctx.mat(item.color ?? "#d8cdb4");
  const curve = new THREE.TorusGeometry(3.4, 0.9, 8, 20, Math.PI);
  return group(
    piece(B(6, 13, 6), stone, -6.4, 6.5), piece(B(6, 13, 6), stone, 6.4, 6.5),
    piece(curve, stone, 0, 9.6, 0), piece(B(18.8, 3.4, 6.2), stone, 0, 14.4),
    piece(B(18.8, 4, 5.6), ctx.mat(item.accent ?? "#cbbf9f"), 0, 18.1),
  );
}

export function pyramid(item, ctx) {
  return group(piece(new THREE.ConeGeometry(28, 30, 4).rotateY(Math.PI / 4), ctx.mat(item.color ?? "#d8b87a"), 0, 15));
}

/** With text: big letters on a plinth (like a city's name or a word). Without: an obelisk. */
export function monument(item, ctx) {
  const stone = ctx.mat(item.accent ?? "#cfc8bb");
  if (!item.text) {
    const shaft = C(0.9 / Math.SQRT2 * 1.4, 1.6 / Math.SQRT2 * 1.4, 20, 4).rotateY(Math.PI / 4);
    return group(piece(B(6, 3, 6), stone, 0, 1.5), piece(shaft, ctx.mat(item.color ?? "#e4ddcf"), 0, 13), piece(new THREE.ConeGeometry(1.3, 2, 4).rotateY(Math.PI / 4), ctx.mat(item.color ?? "#e4ddcf"), 0, 24));
  }
  const word = ctx.panel(item.text, 16, { color: item.color ?? "#f2c12e", weight: 900 });
  word.position.set(0, 4, 0);
  return group(piece(B(17, 2, 3), stone, 0, 1), word);
}

/** A bronze figure on a pedestal, 10 m tall, right arm raised. */
export function statue(item, ctx) {
  const bronze = ctx.mat(item.color ?? "#7a6040", "metal"), base = ctx.mat(item.accent ?? "#cfc8bb");
  const limb = (r, h, x, y, z, tilt) => { const m = piece(C(r * 0.85, r, h, 10), bronze, x, y, z); m.rotation.z = tilt; return m; };
  return group(
    piece(B(3.4, 3, 3.4), base, 0, 1.5), piece(B(3.8, 0.4, 3.8), base, 0, 3.2),
    limb(0.3, 2.3, -0.3, 4.55, 0, 0.03), limb(0.3, 2.3, 0.3, 4.55, 0, -0.03),
    piece(C(0.58, 0.62, 0.6, 14), bronze, 0, 5.8), piece(C(0.82, 0.56, 2.3, 14).scale(1, 1, 0.7), bronze, 0, 7.2),
    piece(new THREE.SphereGeometry(0.3, 12, 8), bronze, -0.82, 8.2, 0), piece(new THREE.SphereGeometry(0.3, 12, 8), bronze, 0.82, 8.2, 0),
    piece(C(0.2, 0.24, 0.4, 10), bronze, 0, 8.5), piece(new THREE.SphereGeometry(0.42, 16, 12), bronze, 0, 9.0),
    limb(0.18, 2.2, 1.2, 9.2, 0, -0.4), limb(0.18, 2.3, -0.98, 7.0, 0, 0.1),
    piece(new THREE.SphereGeometry(0.22, 10, 8), bronze, 1.64, 10.2, 0),
  );
}

export function castle() {
  const fortress = makeCastle();
  fortress.position.y = -(CASTLE_Y - 2);
  return group(fortress);
}
