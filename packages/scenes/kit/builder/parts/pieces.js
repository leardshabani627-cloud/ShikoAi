// Small building blocks for parts: a placed mesh, a group, a canvas texture, a wavy cloth, a five-point star.
import * as THREE from "three";

/** A mesh with its geometry's centre at (x, y, z), turned `ry` radians around the vertical. */
export function piece(geometry, material, x = 0, y = 0, z = 0, ry = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z); mesh.rotation.y = ry;
  return mesh;
}

export function group(...children) {
  const g = new THREE.Group();
  for (const child of children.flat()) g.add(child);
  return g;
}

/** A texture painted on a canvas by `paint(g, w, h)`. */
export function painted(w, h, paint) {
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  paint(canvas.getContext("2d"), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 4;
  return texture;
}

/** Multiplies a geometry's UVs, so one texture tile repeats over a big face. */
export function tileUv(geometry, sx, sy) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
  return geometry;
}

/** A cloth `w` × `h` hanging from its left edge at the origin, frozen mid-wave, facing +z. */
export function clothGeometry(w, h) {
  const geo = new THREE.PlaneGeometry(w, h, 24, 8); geo.translate(w / 2, -h / 2, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i += 1) { const x = p.getX(i); p.setZ(i, Math.sin(x * 1.3 - 0.6) * 0.12 * x); }
  geo.computeVertexNormals();
  return geo;
}

/** Draws a filled five-point star of radius r at (x, y). */
export function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 === 0 ? r : r * 0.42;
    g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.closePath(); g.fill();
}

/** A lit canvas material (for screens, signs and glowing things), unaffected by fog and tone mapping. */
export function glowMaterial(texture) {
  return new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, side: THREE.DoubleSide });
}
