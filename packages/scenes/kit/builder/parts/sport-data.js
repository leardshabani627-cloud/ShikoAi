// Sport and data: stadium, goal, ball, desk, screen, book, globe, chart-bars. Base at y = 0, front toward +z.
import * as THREE from "three";
import { group, painted, piece } from "./pieces.js";

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = (rt, rb, h, s = 12) => new THREE.CylinderGeometry(rt, rb, h, s);

const pitchMap = painted(512, 768, (g, w, h) => {
  for (let i = 0; i < 12; i += 1) { g.fillStyle = i % 2 ? "#3f8a3a" : "#479a40"; g.fillRect(0, (i * h) / 12, w, h / 12); }
  g.strokeStyle = "#f4f4f4"; g.lineWidth = 4;
  g.strokeRect(20, 20, w - 40, h - 40); g.beginPath(); g.moveTo(20, h / 2); g.lineTo(w - 20, h / 2); g.stroke();
  g.beginPath(); g.arc(w / 2, h / 2, 60, 0, Math.PI * 2); g.stroke();
  g.strokeRect(w / 2 - 120, 20, 240, 110); g.strokeRect(w / 2 - 120, h - 130, 240, 110);
});

/** A pitch 68 × 105 m with four stands (seats in `accent`) and floodlights. */
export function stadium(item, ctx) {
  const pitch = piece(new THREE.PlaneGeometry(68, 105).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: pitchMap, roughness: 0.9 }), 0, 0.05);
  const shell = ctx.mat(item.color ?? "#9aa0a8"), seats = ctx.mat(item.accent ?? "#c0392b");
  const parts = [pitch];
  for (const [w, x, z, ry] of [[112, 0, 64, 0], [112, 0, -64, Math.PI], [80, 46, 0, Math.PI / 2], [80, -46, 0, -Math.PI / 2]]) {
    const stand = new THREE.Group(); stand.position.set(x, 0, z); stand.rotation.y = ry;
    const tier = piece(B(w, 1, 18), seats, 0, 7, 5); tier.rotation.x = -0.55;
    stand.add(tier, piece(B(w, 16, 2), shell, 0, 8, 13.5), piece(B(w, 1, 16), shell, 0, 17, 6));
    parts.push(stand);
  }
  for (const [x, z] of [[50, 70], [-50, 70], [50, -70], [-50, -70]]) parts.push(piece(C(0.6, 0.8, 30), shell, x, 15, z), piece(B(6, 3, 1), ctx.mat("#fff8e0", "glow"), x, 31, z));
  return group(parts);
}

export function goal(item, ctx) {
  const post = ctx.mat(item.color ?? "#f4f4f4"), net = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
  return group(
    piece(C(0.06, 0.06, 2.44), post, -3.66, 1.22), piece(C(0.06, 0.06, 2.44), post, 3.66, 1.22),
    piece(C(0.06, 0.06, 7.44).rotateZ(Math.PI / 2), post, 0, 2.44), piece(B(7.3, 2.4, 2), net, 0, 1.2, -1.05),
  );
}

/** A football 1 m across (scale 0.22 for life size), black patches on white. */
export function ball(item, ctx) {
  const map = painted(256, 128, (g, w, h) => {
    g.fillStyle = item.color ?? "#f6f6f6"; g.fillRect(0, 0, w, h); g.fillStyle = item.accent ?? "#141414";
    for (let i = 0; i < 12; i += 1) { g.beginPath(); g.arc(((i % 6) + (i > 5 ? 0.5 : 0)) * (w / 6), i > 5 ? h * 0.72 : h * 0.3, 12, 0, Math.PI * 2); g.fill(); }
  });
  return group(piece(new THREE.SphereGeometry(0.5, 24, 16), new THREE.MeshStandardMaterial({ map, roughness: 0.5 }), 0, 0.5, 0, ctx.rng() * 3));
}

export function desk(item, ctx) {
  const wood = ctx.mat(item.color ?? "#8a6a4a"), legs = ctx.mat(item.accent ?? "#2a2a2a", "metal");
  return group(piece(B(4, 0.12, 2), wood, 0, 1.5), [[-1.8, -0.85], [1.8, -0.85], [-1.8, 0.85], [1.8, 0.85]].map(([x, z]) => piece(B(0.1, 1.45, 0.1), legs, x, 0.72, z)));
}

/** A big screen 16 × 9 m on a stand, glowing, with `text` on it (headline, number, name). */
export function screen(item, ctx) {
  const face = ctx.panel(item.text ?? " ", 16, { bg: item.color ?? "#0b1530", color: item.accent ?? "#ffffff", h: 576 });
  face.position.set(0, 9.5, 0.36); face.scale.y = 2.25;
  return group(piece(B(16.8, 9.8, 0.6), ctx.mat("#141418", "metal"), 0, 9.5), face, piece(B(1, 5, 1), ctx.mat("#2a2a30", "metal"), 0, 2.5));
}

export function book(item, ctx) {
  const cover = ctx.mat(item.color ?? "#7a2a2a"), pages = ctx.mat(item.accent ?? "#f2ead8");
  return group(piece(B(3.2, 0.12, 4.2), cover, 0, 0.06), piece(B(3, 0.7, 4), pages, 0.05, 0.47), piece(B(3.2, 0.12, 4.2), cover, 0, 0.88), piece(B(0.14, 0.94, 4.2), cover, -1.6, 0.47));
}

/** A globe 10 m across: seeded land masses in `accent` on an ocean in `color`, on a gold ring. */
export function globe(item, ctx) {
  const map = painted(1024, 512, (g, w, h) => {
    g.fillStyle = item.color ?? "#1d5a9a"; g.fillRect(0, 0, w, h); g.fillStyle = item.accent ?? "#5a9a4a";
    for (let i = 0; i < 14; i += 1) {
      const cx = ctx.rng() * w, cy = h * (0.2 + ctx.rng() * 0.6);
      for (let k = 0; k < 9; k += 1) { g.beginPath(); g.ellipse(cx + (ctx.rng() - 0.5) * 120, cy + (ctx.rng() - 0.5) * 70, 20 + ctx.rng() * 50, 14 + ctx.rng() * 34, ctx.rng() * 3, 0, Math.PI * 2); g.fill(); }
    }
    g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 1;
    for (let x = 0; x < w; x += w / 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y < h; y += h / 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  });
  const ring = piece(new THREE.TorusGeometry(5.6, 0.15, 8, 64), ctx.mat("#c9a548", "metal"), 0, 6.2); ring.rotation.z = 0.4;
  return group(piece(new THREE.SphereGeometry(5, 48, 32), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }), 0, 6.2), ring, piece(C(0.3, 1.4, 1.2, 20), ctx.mat("#c9a548", "metal"), 0, 0.6));
}

/** Bars from `text` (numbers separated by commas), the tallest 30 m, each labelled with its number. */
export function chartBars(item, ctx) {
  const values = (item.text ?? "3,5,8").split(",").map((v) => Number.parseFloat(v)).filter((v) => Number.isFinite(v) && v >= 0).slice(0, 8);
  const top = Math.max(...values, 1), bar = ctx.mat(item.color ?? "#ff5a36"), parts = [];
  values.forEach((v, i) => {
    const h = Math.max(0.4, (v / top) * 30), x = (i - (values.length - 1) / 2) * 6;
    const label = ctx.panel(String(v), 5, { color: "#ffffff", weight: 800 }); label.position.set(x, h + 1.2, 0);
    parts.push(piece(new THREE.BoxGeometry(4, h, 4), bar, x, h / 2), label);
  });
  return group(piece(B(values.length * 6 + 2, 0.6, 7), ctx.mat(item.accent ?? "#22252b"), 0, 0.3), parts);
}
