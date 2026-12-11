// The ground of a built place: a large plane by kind (grass, sand, snow, rock, water, asphalt, floor, lunar, mars),
// flat in the middle where things stand, with optional hills further out. "none" is for space.
import * as THREE from "three";

/** Kind → [main colour, second colour, roughness, metalness]. */
const KINDS = {
  grass: [0x5a7a3a, 0x3c5a28, 0.95, 0], sand: [0xd8c08a, 0xbfa26a, 0.95, 0], snow: [0xeef2f6, 0xcdd6e0, 0.85, 0],
  rock: [0x7a7268, 0x55504a, 1, 0], water: [0x245476, 0x1a3c58, 0.12, 0.35], asphalt: [0x3a3c40, 0x2a2c30, 0.9, 0],
  floor: [0x8c8884, 0x6c6864, 0.55, 0.05], lunar: [0x9c9c9a, 0x6c6c6a, 1, 0], mars: [0xb4582e, 0x7e3a1c, 1, 0],
};
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Height of the ground at (x, z): 0 within 70 m of the centre, hills rising up to `hills` × 30 m beyond. */
export function groundHeight(ground) {
  const amp = ground.kind === "water" || ground.kind === "none" ? 0 : (ground.hills || 0) * 30;
  if (amp === 0) return () => 0;
  return (x, z) => amp * smooth(70, 230, Math.hypot(x, z)) * (0.55 + 0.3 * Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017) + 0.15 * Math.sin(x * 0.07 + z * 0.05));
}

/** The ground mesh (or null for "none") and its height function. */
export function makeGround(ground) {
  const heightAt = groundHeight(ground);
  if (ground.kind === "none") return { mesh: null, heightAt };
  const [main, second, roughness, metalness] = KINDS[ground.kind] ?? KINDS.grass;
  const a = new THREE.Color(ground.color ?? main), b = ground.color ? a.clone().multiplyScalar(0.78) : new THREE.Color(second);
  const geo = new THREE.PlaneGeometry(1600, 1600, 200, 200); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, colors = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), z = p.getZ(i); p.setY(i, heightAt(x, z));
    const n = 0.5 + 0.3 * Math.sin(x * 0.11 + Math.cos(z * 0.07) * 2) * Math.cos(z * 0.09) + 0.2 * Math.sin(x * 0.43 + z * 0.37);
    c.copy(a).lerp(b, Math.min(1, Math.max(0, n))); colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3)); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness }));
  mesh.receiveShadow = true;
  return { mesh, heightAt };
}
