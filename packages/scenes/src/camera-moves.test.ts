import { describe, expect, it } from "vitest";
import { CAMERA_MOVES, cameraMove, type Vec3 } from "../kit/builder/camera-moves.js";

const target = { center: [0, 10, 0] as Vec3, radius: 10 };
const bounds = { min: [-50, 0, -50] as Vec3, max: [50, 40, 50] as Vec3 };
const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const at = (move: string, u: number) => cameraMove(move, target, bounds, u);
const azimuth = (p: Vec3) => Math.atan2(p[0] - target.center[0], p[2] - target.center[2]);

describe("camera moves", () => {
  it("has the 13 moves of the manifest", () => {
    expect(CAMERA_MOVES).toEqual(["establishing", "push-in", "pull-out", "orbit", "crane-up", "crane-down", "fly-over", "truck-left", "truck-right", "low-angle", "top-down", "close-up", "follow"]);
  });

  it("keeps every move above the ground, outside the target and looking at it", () => {
    for (const move of CAMERA_MOVES) {
      for (const u of [0, 0.5, 1]) {
        const { pos, look } = at(move, u);
        expect(pos[1], `${move} ${u} height`).toBeGreaterThan(0.5);
        expect(dist(pos, target.center), `${move} ${u} distance`).toBeGreaterThan(target.radius);
        expect(dist(look, target.center), `${move} ${u} look`).toBeLessThan(target.radius * 1.2);
      }
    }
  });

  it("moves the way each name says", () => {
    expect(Math.abs(azimuth(at("orbit", 1).pos) - azimuth(at("orbit", 0).pos))).toBeGreaterThan(Math.PI / 3);
    expect(dist(at("push-in", 1).pos, target.center)).toBeLessThan(dist(at("push-in", 0).pos, target.center));
    expect(dist(at("pull-out", 1).pos, target.center)).toBeGreaterThan(dist(at("pull-out", 0).pos, target.center));
    expect(at("crane-up", 1).pos[1]).toBeGreaterThan(at("crane-up", 0).pos[1] + 5);
    expect(at("crane-down", 1).pos[1]).toBeLessThan(at("crane-down", 0).pos[1] - 5);
    expect(at("truck-left", 1).pos[0]).toBeLessThan(at("truck-left", 0).pos[0]);
    expect(at("truck-right", 1).pos[0]).toBeGreaterThan(at("truck-right", 0).pos[0]);
    expect(at("top-down", 0.5).pos[1]).toBeGreaterThan(target.radius * 2.5);
  });

  it("falls back to establishing for a move it doesn't know", () => {
    expect(at("spin-wildly", 0.5)).toEqual(at("establishing", 0.5));
  });
});
