// City parts: building, skyscraper, house, tower, road, lamp-post, sign, bridge. Base at y = 0, front toward +z.
import * as THREE from "three";
import { group, painted, piece, tileUv } from "./pieces.js";

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = (rt, rb, h, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s);

/** One tile of facade: a wall with a window, lit in a seeded pattern (the emissive map). */
const windowTile = (lit) => painted(64, 64, (g, w, h) => {
  g.fillStyle = lit ? "#000" : "#fff"; g.fillRect(0, 0, w, h);
  g.fillStyle = lit ? "#ffd89a" : "#3a4250"; g.fillRect(14, 12, 36, 40);
});
const wallMap = windowTile(false), litMap = windowTile(true);
const facades = new Map();

/** A facade material in `color`: windows that glow faintly, so a city reads at night as well as by day. */
function facade(color, glass = false) {
  const key = `${color}|${glass}`;
  if (!facades.has(key)) {
    facades.set(key, new THREE.MeshStandardMaterial({
      color, map: wallMap, emissiveMap: litMap, emissive: 0xffffff, emissiveIntensity: 0.55,
      roughness: glass ? 0.25 : 0.85, metalness: glass ? 0.5 : 0.05,
    }));
  }
  return facades.get(key);
}

export function building(item, ctx) {
  const wall = facade(item.color ?? "#b9b2a6");
  const body = piece(tileUv(B(14, 24, 14), 4, 7), wall, 0, 12);
  return group(body, piece(B(14.6, 0.8, 14.6), ctx.mat(item.accent ?? "#5a5650"), 0, 24.4));
}

export function skyscraper(item, ctx) {
  const glass = facade(item.color ?? "#6a7d96", true), trim = ctx.mat(item.accent ?? "#c8ccd2", "metal");
  return group(
    piece(tileUv(B(18, 70, 18), 5, 20), glass, 0, 35),
    piece(tileUv(B(13, 16, 13), 4, 5), glass, 0, 78),
    piece(B(13.6, 1, 13.6), trim, 0, 86.5),
    piece(C(0.25, 0.4, 14, 6), trim, 0, 94),
    piece(new THREE.SphereGeometry(0.6, 8, 6), ctx.mat("#ff3b30", "glow"), 0, 101),
  );
}

export function house(item, ctx) {
  const wall = ctx.mat(item.color ?? "#e8dcc8"), roof = ctx.mat(item.accent ?? "#9a3a2a"), dark = ctx.mat("#3a2a20");
  const ridge = C(0.001, 5.6, 3.2, 4).rotateY(Math.PI / 4).scale(1.45, 1, 1.25);
  return group(
    piece(B(8, 5, 7), wall, 0, 2.5), piece(ridge, roof, 0, 6.6),
    piece(B(1.4, 2.4, 0.2), dark, 0, 1.2, 3.55),
    piece(B(1.4, 1.2, 0.2), ctx.mat("#ffd89a", "glow"), -2.5, 3, 3.55), piece(B(1.4, 1.2, 0.2), ctx.mat("#ffd89a", "glow"), 2.5, 3, 3.55),
  );
}

export function tower(item, ctx) {
  const body = ctx.mat(item.color ?? "#d8d8d8"), band = ctx.mat(item.accent ?? "#c0392b");
  return group(
    piece(C(2, 3.2, 40, 20), body, 0, 20), piece(new THREE.SphereGeometry(5, 24, 16), body, 0, 42),
    piece(C(5.2, 5.2, 1.2, 24), band, 0, 42), piece(C(1.2, 1.6, 8, 12), body, 0, 50),
    piece(C(0.2, 0.3, 10, 6), band, 0, 59),
  );
}

const roadMap = painted(64, 256, (g, w, h) => {
  g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#e8e2c8"; g.fillRect(w / 2 - 2, 0, 4, h * 0.5);
  g.fillRect(2, 0, 3, h); g.fillRect(w - 5, 0, 3, h);
});

export function road(item) {
  const material = new THREE.MeshStandardMaterial({ color: item.color ?? "#34363a", map: roadMap, roughness: 0.9 });
  const strip = piece(tileUv(new THREE.PlaneGeometry(12, 160).rotateX(-Math.PI / 2), 1, 16), material, 0, 0.06);
  strip.receiveShadow = true;
  return group(strip);
}

export function lampPost(item, ctx) {
  const pole = ctx.mat(item.color ?? "#2a2c30", "metal");
  return group(
    piece(C(0.12, 0.18, 7, 8), pole, 0, 3.5), piece(B(0.12, 0.12, 1.6), pole, 0, 7, 0.75),
    piece(new THREE.SphereGeometry(0.35, 12, 8), ctx.mat(item.accent ?? "#ffd28a", "glow"), 0, 6.8, 1.5),
  );
}

export function sign(item, ctx) {
  const post = ctx.mat("#9aa0a6", "metal"), board = ctx.panel(item.text ?? "SHIKO", 8, { bg: item.color ?? "#1f6f3a", color: item.accent ?? "#ffffff" });
  board.position.set(0, 4, 0.12);
  return group(piece(C(0.12, 0.12, 5, 8), post, -3, 2.5), piece(C(0.12, 0.12, 5, 8), post, 3, 2.5), piece(B(8.2, 2.2, 0.2), post, 0, 5), board);
}

export function bridge(item, ctx) {
  const deck = ctx.mat(item.color ?? "#8a8f96"), steel = ctx.mat(item.accent ?? "#b8402a", "metal");
  const parts = [piece(B(80, 1.4, 10), deck, 0, 8), piece(B(80, 0.8, 0.3), steel, 0, 9.1, 4.9), piece(B(80, 0.8, 0.3), steel, 0, 9.1, -4.9)];
  for (const x of [-22, 22]) {
    for (const z of [-4.6, 4.6]) parts.push(piece(B(1.6, 30, 1.6), steel, x, 15, z));
    parts.push(piece(B(1.6, 1.6, 10.8), steel, x, 29, 0), piece(B(2.4, 8, 12), deck, x, 4, 0));
    for (const z of [-4.8, 4.8]) {
      for (const dir of [-1, 1]) {
        const cable = piece(C(0.12, 0.12, 30, 4), steel, x + dir * 12, 19, z);
        cable.rotation.z = dir * 0.92; parts.push(cable);
      }
    }
  }
  return group(parts);
}
