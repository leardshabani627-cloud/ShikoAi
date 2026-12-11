export type Vec3 = [number, number, number];

export declare const CAMERA_MOVES: string[];

export declare function cameraMove(
  move: string,
  target: { center: Vec3; radius: number; fit?: number },
  bounds: { min: Vec3; max: Vec3 },
  u: number,
): { pos: Vec3; look: Vec3 };
