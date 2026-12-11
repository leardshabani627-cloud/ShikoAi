// Space: rocket, satellite, planet, moon, stars. Planets and moons are big spheres; stars is a backdrop.
import * as THREE from "three";
import { group, painted, piece } from "./pieces.js";

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = (rt, rb, h, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s);

/** A rocket on its flame: the flame (tip at y = 0) glows, the body stands on it. Pair with motion "rise". */
export function rocket(item, ctx) {
  const body = ctx.mat(item.color ?? "#f2f2f2", "metal"), nose = ctx.mat(item.accent ?? "#1a1a1a");
  const fins = [0, 1, 2, 3].map((i) => piece(B(0.25, 4, 3).translate(0, 0, 2.6), nose, 0, 6.5, 0, (i * Math.PI) / 2));
  return group(
    piece(new THREE.ConeGeometry(1.8, 4, 16).rotateX(Math.PI), ctx.mat("#ffb347", "glow"), 0, 2),
    piece(C(1.4, 1.9, 1.6, 16), ctx.mat("#3a3a3a", "metal"), 0, 4.6), piece(C(2, 2, 26, 24), body, 0, 18.4),
    piece(new THREE.ConeGeometry(2, 6, 24), nose, 0, 34.4), fins,
  );
}

export function satellite(item, ctx) {
  const foil = ctx.mat(item.accent ?? "#c9a548", "metal"), cells = ctx.mat(item.color ?? "#22407a", "metal");
  const dish = piece(new THREE.SphereGeometry(1.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3).rotateX(Math.PI / 2), ctx.mat("#e8e8e8"), 0, 1.6, 2.2);
  return group(piece(B(2, 2.4, 3), foil, 0, 1.2), piece(B(9, 0.1, 2.6), cells, -6, 1.4), piece(B(9, 0.1, 2.6), cells, 6, 1.4), piece(B(3, 0.15, 0.15), foil, 0, 1.4), dish);
}

/** Banded texture between two colours, seeded so it's the same in every frame. */
function bands(a, b, rng) {
  return painted(512, 256, (g, w, h) => {
    const ca = new THREE.Color(a), cb = new THREE.Color(b);
    for (let y = 0; y < h; y += 4) {
      const k = 0.5 + 0.5 * Math.sin(y * 0.07 + rng() * 0.6) * Math.cos(y * 0.019);
      g.fillStyle = `#${ca.clone().lerp(cb, k).getHexString()}`; g.fillRect(0, y, w, 4);
    }
  });
}

/** A planet 40 m across in bands of `color` and `accent` (Mars: red and brown; Earth: use globe). */
export function planet(item, ctx) {
  const material = new THREE.MeshStandardMaterial({ map: bands(item.color ?? "#c1663a", item.accent ?? "#7a3a1e", ctx.rng), roughness: 0.95 });
  return group(piece(new THREE.SphereGeometry(20, 48, 32), material, 0, 20));
}

export function moon(item, ctx) {
  const map = painted(512, 256, (g, w, h) => {
    g.fillStyle = item.color ?? "#a8a8a4"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i += 1) {
      g.fillStyle = `rgba(40,40,40,${0.1 + ctx.rng() * 0.25})`;
      g.beginPath(); g.arc(ctx.rng() * w, ctx.rng() * h, 3 + ctx.rng() * 18, 0, Math.PI * 2); g.fill();
    }
  });
  return group(piece(new THREE.SphereGeometry(10, 40, 28), new THREE.MeshStandardMaterial({ map, roughness: 1 }), 0, 10));
}

/** A field of stars on a far shell around the place: a backdrop for space, not a camera target. */
export function stars(item, ctx) {
  const points = [];
  for (let i = 0; i < 2500; i += 1) {
    const u = ctx.rng() * 2 - 1, a = ctx.rng() * Math.PI * 2, r = 700 + ctx.rng() * 300, s = Math.sqrt(1 - u * u);
    points.push(Math.cos(a) * s * r, u * r, Math.sin(a) * s * r);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  const field = new THREE.Points(geo, new THREE.PointsMaterial({ color: item.color ?? "#ffffff", size: 2.2, sizeAttenuation: false, fog: false }));
  const g = group(field); g.userData.backdrop = true;
  return g;
}
