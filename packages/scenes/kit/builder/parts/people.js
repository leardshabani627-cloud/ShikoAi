// People: person, crowd, rider, tent, fire. Base at y = 0, facing +z.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { horseGeo, tentGeo } from "../../engine/props.js";
import { group, piece } from "./pieces.js";

/** One standing figure, 1.8 m, arms down or one arm raised. */
function figure(raised = false) {
  const parts = [new THREE.CapsuleGeometry(0.24, 0.9, 4, 8).translate(0, 0.75, 0), new THREE.SphereGeometry(0.16, 10, 8).translate(0, 1.6, 0)];
  if (raised) parts.push(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 5).rotateZ(-0.3).translate(0.32, 1.65, 0));
  return mergeGeometries(parts.map((g) => g.toNonIndexed()));
}

export function person(item, ctx) {
  const skin = ctx.mat(item.accent ?? "#d8a880");
  return group(piece(figure(false), ctx.mat(item.color ?? "#3a4a6a")), piece(new THREE.SphereGeometry(0.165, 10, 8), skin, 0, 1.6, 0.01));
}

/** About 60 people packed within 9 m, a third with an arm raised, in three colours. */
export function crowd(item, ctx) {
  const lots = [[], [], []];
  for (let i = 0; i < 60; i += 1) {
    const a = ctx.rng() * Math.PI * 2, r = Math.sqrt(ctx.rng()) * 9, s = 0.9 + ctx.rng() * 0.2;
    const geo = figure(ctx.rng() < 0.35).scale(s, s, s).rotateY(ctx.rng() * 0.6 - 0.3).translate(Math.cos(a) * r, 0, Math.sin(a) * r);
    lots[i % 3].push(geo);
  }
  const colours = [item.color ?? "#c0392b", item.accent ?? "#1f1f24", "#e8e2d4"];
  return group(lots.map((geos, i) => piece(mergeGeometries(geos), ctx.mat(colours[i]))));
}

export function rider(item, ctx) {
  return group(piece(horseGeo(true), ctx.mat(item.color ?? "#2a1e16")));
}

export function tent(item, ctx) {
  return group(piece(tentGeo(), ctx.mat(item.color ?? "#e6dcc6")));
}

export function fire(item, ctx) {
  const logs = [0, 1, 2].map((i) => piece(new THREE.CylinderGeometry(0.12, 0.14, 1.6, 6).rotateZ(Math.PI / 2), ctx.mat("#3a2414"), 0, 0.15, 0, (i * Math.PI) / 3));
  return group(
    logs, piece(new THREE.ConeGeometry(0.6, 1.8, 8), ctx.mat(item.color ?? "#ff7a1a", "glow"), 0, 1.1),
    piece(new THREE.ConeGeometry(0.35, 1.2, 8), ctx.mat(item.accent ?? "#ffd25a", "glow"), 0.1, 0.9, 0.1),
  );
}
