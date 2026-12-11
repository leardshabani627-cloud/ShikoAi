// Flags on poles: flag (two stripes and an emblem), flag-albania, flag-kosovo. A 6 × 4 m cloth on a 12 m pole.
import * as THREE from "three";
import { eagle, flagTex } from "../../engine/props.js";
import { clothGeometry, group, painted, piece, star } from "./pieces.js";

const W = 6, H = 4, POLE = 12;

/** Kosovo's outline, simplified from its border (x right, y down, 0–1): the north tip at the top, Dragash at the bottom. */
const KOSOVO = [[0.43, 0], [0.54, 0.09], [0.67, 0.18], [0.79, 0.24], [0.88, 0.33], [0.98, 0.48], [1, 0.62], [0.9, 0.69], [0.78, 0.77], [0.64, 0.83], [0.53, 0.89],
  [0.41, 1], [0.3, 0.97], [0.29, 0.87], [0.2, 0.76], [0.12, 0.69], [0, 0.55], [0.03, 0.44], [0.12, 0.37], [0.23, 0.28], [0.29, 0.19], [0.35, 0.11]];

const kosovoTex = painted(768, 512, (g, w, h) => {
  g.fillStyle = "#244aa5"; g.fillRect(0, 0, w, h);
  const [mx, my, mw, mh] = [w * 0.29, h * 0.31, w * 0.42, h * 0.6];
  g.fillStyle = "#d0a650"; g.beginPath();
  KOSOVO.forEach(([x, y], i) => (i ? g.lineTo(mx + x * mw, my + y * mh) : g.moveTo(mx + x * mw, my + y * mh)));
  g.closePath(); g.fill();
  g.fillStyle = "#ffffff";
  for (let i = 0; i < 6; i += 1) { const a = Math.PI * (1.18 + (i * 0.64) / 5); star(g, w / 2 + Math.cos(a) * w * 0.25, h * 0.5 + Math.sin(a) * h * 0.4, h * 0.045); }
});

/** Two horizontal stripes and an emblem: eagle, stars, sun, cross or crescent. */
function emblemTex(top, bottom, emblem) {
  return painted(768, 512, (g, w, h) => {
    g.fillStyle = top; g.fillRect(0, 0, w, h / 2); g.fillStyle = bottom; g.fillRect(0, h / 2, w, h / 2);
    const mark = { eagle: () => eagle(g, w / 2, h / 2 + 8, 1.6), stars: () => [-1, 0, 1].forEach((k) => star(g, w / 2 + k * 110, h / 2, 46)),
      sun: () => sun(g, w / 2, h / 2), cross: () => { g.fillRect(w * 0.3, 0, 70, h); g.fillRect(0, h / 2 - 35, w, 70); },
      crescent: () => crescent(g, w / 2, h / 2) }[emblem];
    g.fillStyle = "#ffffff";
    if (emblem === "eagle") g.fillStyle = "#0b0b0b";
    mark?.();
  });
}

function sun(g, x, y) {
  g.fillStyle = "#f2c12e"; g.beginPath(); g.arc(x, y, 70, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 12; i += 1) { const a = (i * Math.PI) / 6; g.fillRect(x + Math.cos(a) * 90 - 8, y + Math.sin(a) * 90 - 8, 16, 16); }
}

function crescent(g, x, y) {
  g.beginPath(); g.arc(x - 20, y, 90, 0, Math.PI * 2); g.fill();
  g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(x + 10, y, 74, 0, Math.PI * 2); g.fill();
  g.globalCompositeOperation = "source-over"; star(g, x + 80, y, 34);
}

/** A cloth with `texture` on a pole, hanging toward +x, facing +z. */
function onPole(texture, ctx) {
  const cloth = piece(clothGeometry(W, H), new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 0.8 }), 0.12, POLE - 0.2, 0);
  return group(piece(new THREE.CylinderGeometry(0.09, 0.12, POLE, 8), ctx.mat("#c8ccd2", "metal"), 0, POLE / 2), piece(new THREE.SphereGeometry(0.2, 10, 8), ctx.mat("#c9a548", "metal"), 0, POLE + 0.1), cloth);
}

export function flag(item, ctx) {
  return onPole(emblemTex(item.color ?? "#c0392b", item.accent ?? item.color ?? "#c0392b", item.text), ctx);
}

export function flagAlbania(item, ctx) {
  return onPole(flagTex, ctx);
}

export function flagKosovo(item, ctx) {
  return onPole(kosovoTex, ctx);
}
