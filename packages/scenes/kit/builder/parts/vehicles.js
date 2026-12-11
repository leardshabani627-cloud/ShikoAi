// Vehicles: car, bus, tram, plane, ship, boat. Base at y = 0, nose toward +z (a "drive" motion turns them).
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { group, piece } from "./pieces.js";

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = (rt, rb, h, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s);

/** Wheels at the given (x, z) spots, radius r, merged. */
function wheels(spots, r, material) {
  const geo = mergeGeometries(spots.map(([x, z]) => C(r, r, r * 0.7, 14).rotateZ(Math.PI / 2).translate(x, r, z).toNonIndexed()));
  return piece(geo, material);
}
const axles = (halfW, zs) => zs.flatMap((z) => [[-halfW, z], [halfW, z]]);

export function car(item, ctx) {
  const paint = ctx.mat(item.color ?? "#c0392b", "metal"), glass = ctx.mat("#1a2230", "glass"), tyre = ctx.mat("#141414");
  return group(
    piece(B(2, 0.8, 4.4), paint, 0, 0.75), piece(B(1.7, 0.62, 2.2), glass, 0, 1.45, -0.2),
    wheels(axles(0.95, [1.4, -1.4]), 0.38, tyre),
    piece(B(1.6, 0.18, 0.1), ctx.mat("#fff4d0", "glow"), 0, 0.85, 2.21), piece(B(1.6, 0.18, 0.1), ctx.mat("#ff2a2a", "glow"), 0, 0.85, -2.21),
  );
}

export function bus(item, ctx) {
  const paint = ctx.mat(item.color ?? "#f2c12e"), glass = ctx.mat("#1a2230", "glass");
  return group(
    piece(B(2.5, 2.6, 11), paint, 0, 1.8), piece(B(2.56, 0.9, 9.6), glass, 0, 2.4, -0.3), piece(B(2.3, 1, 0.1), glass, 0, 2.4, 5.5),
    wheels(axles(1.2, [3.6, -3.4]), 0.5, ctx.mat("#141414")),
  );
}

export function tram(item, ctx) {
  const paint = ctx.mat(item.color ?? "#d23c3c"), glass = ctx.mat("#1a2230", "glass"), steel = ctx.mat("#4a4e54", "metal");
  const arm = piece(B(0.08, 1.6, 0.08), steel, 0, 4.2, 0); arm.rotation.x = 0.6;
  return group(
    piece(B(2.6, 2.8, 16), paint, 0, 1.9), piece(B(2.66, 1, 14.6), glass, 0, 2.6), piece(B(2.6, 0.3, 16), ctx.mat(item.accent ?? "#f0f0f0"), 0, 3.45),
    arm, piece(B(1.4, 0.08, 0.2), steel, 0, 4.9, 0.4), wheels(axles(1.1, [5.5, -5.5]), 0.45, steel),
  );
}

export function plane(item, ctx) {
  const body = ctx.mat(item.color ?? "#f0f0f0", "metal"), tail = ctx.mat(item.accent ?? "#1d4f9a");
  const fin = piece(B(0.4, 5, 3.4), tail, 0, 4.4, -12); fin.rotation.x = -0.35;
  return group(
    piece(C(1.7, 1.7, 26, 20).rotateX(Math.PI / 2), body, 0, 2, 0), piece(new THREE.SphereGeometry(1.7, 20, 12).scale(1, 1, 2), body, 0, 2, 13),
    piece(new THREE.ConeGeometry(1.7, 5, 20).rotateX(-Math.PI / 2), body, 0, 2.3, -15.4),
    piece(B(30, 0.35, 4.6), body, 0, 1.4, 0.5), piece(B(10, 0.3, 2.4), body, 0, 2.6, -13.5), fin,
    piece(C(0.8, 0.8, 3.2, 14).rotateX(Math.PI / 2), tail, -6, 0.6, 1.5), piece(C(0.8, 0.8, 3.2, 14).rotateX(Math.PI / 2), tail, 6, 0.6, 1.5),
  );
}

export function ship(item, ctx) {
  const hull = ctx.mat(item.color ?? "#2b2f38"), deck = ctx.mat(item.accent ?? "#e8e8e8");
  const bow = new THREE.ConeGeometry(5, 10, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(1, 0.55, 1);
  return group(
    piece(B(10, 5, 40), hull, 0, 2.5), piece(bow, hull, 0, 3, 25),
    piece(B(8, 4, 12), deck, 0, 7, -10), piece(B(6, 3, 8), deck, 0, 10.5, -11),
    piece(C(1.2, 1.4, 6, 12), ctx.mat("#b8402a"), 0, 14, -14), piece(B(9.6, 0.4, 26), deck, 0, 5.2, 6),
  );
}

export function boat(item, ctx) {
  const sail = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.4, -1.6), new THREE.Vector3(0, 8, 0.1), new THREE.Vector3(0, 1.4, 2)]);
  sail.computeVertexNormals();
  const cloth = new THREE.MeshStandardMaterial({ color: item.color ?? "#f4f1ea", side: THREE.DoubleSide, roughness: 0.8 });
  return group(
    piece(B(2.4, 1, 6.5), ctx.mat(item.accent ?? "#8a5a32"), 0, 0.5), piece(new THREE.ConeGeometry(1.2, 2, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(1, 0.4, 1), ctx.mat(item.accent ?? "#8a5a32"), 0, 0.6, 4.2),
    piece(C(0.08, 0.1, 7.5, 6), ctx.mat("#d8d0c0"), 0, 4.6, 0.1), piece(sail, cloth),
  );
}
