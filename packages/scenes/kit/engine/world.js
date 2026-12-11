// The outdoor world every kit set shares: renderer, sky with sun glow and stars, lights, mountains with the castle
// peak at the origin, a long valley to the south (+z), forests, the castle and its keep flag.
import * as THREE from "three";
import { createStage, rng, clamp01 } from "../assets/vendor/mf-three.js";
import { H, smooth, MAT, flagTex, waveMaterial, flagGeometry, makeCastle, treeGeo } from "./props.js";
import { skyUniforms, skyDome } from "./sky.js";

export const { renderer, scene, camera } = createStage({ fov: 34, near: 0.1, far: 1400, shadows: true, toneMapping: "aces", exposure: 1, background: "#000000" });
export const timeU = { value: 0 };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** A point on the ground (plus `up`). */
export const G = (x, z, up = 0) => V(x, H(x, z) + up, z);
const r = rng("shikoai-world");

export const skyU = skyUniforms();
scene.add(skyDome(skyU));

export const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 400 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
export const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
export const flashL = new THREE.PointLight(0xffd0a0, 0, 300, 0.8);
export const fireL = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xff8a3a, 0, 40, 1.4); scene.add(l); return l; });
scene.add(sun, sun.target, hemi, flashL); scene.fog = new THREE.Fog(0, 50, 400);

const valleyF = (x, z) => (1 - smooth(48, 95, Math.abs(x))) * smooth(12, 50, z);
function groundColors(tg) {
  const tp = tg.attributes.position, cols = [], col = new THREE.Color();
  const grass = new THREE.Color(0x5a6e38), grass2 = new THREE.Color(0x3f5a2c), rock = new THREE.Color(0x7a7268), dirt = new THREE.Color(0x8a7450), snowC = new THREE.Color(0xe8ecf0);
  for (let i = 0; i < tp.count; i += 1) {
    const x = tp.getX(i), z = tp.getZ(i), y = H(x, z); tp.setY(i, y);
    const n = 0.5 + 0.3 * Math.sin(x * 0.13 + Math.cos(z * 0.09) * 2) * Math.cos(z * 0.11) + 0.2 * Math.sin(x * 0.5 + z * 0.4);
    const slope = Math.abs(H(x + 1, z) - y) + Math.abs(H(x, z + 1) - y);
    col.copy(grass).lerp(grass2, n).lerp(rock, clamp01((slope - 0.55) * 1.6)).lerp(snowC, clamp01((y - 46) / 12));
    const road = (Math.abs(x - 5 - (z - 16) * 0.02) < 1.8 && z > 14 && z < 60) || (Math.abs(x) < 2.2 && z > 58);
    if (road) col.lerp(dirt, 0.7);
    if (Math.hypot(x, z) < 12) col.lerp(dirt, 0.6);
    cols.push(col.r, col.g, col.b);
  }
  return cols;
}
const tg = new THREE.PlaneGeometry(1100, 1100, 330, 330); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, 160);
tg.setAttribute("color", new THREE.Float32BufferAttribute(groundColors(tg), 3)); tg.computeVertexNormals();
const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); ground.receiveShadow = true; scene.add(ground);

/** The ridge where the hook rider stands, and places kept free of trees for cameras and riders. */
export const CLIFF = () => G(-94, 158);
const KEEP_CLEAR = [[-94, 158, 9], [-86, 161, 7], [-78, 165, 7], [-68, 170, 6], [-100, 150, 6], [-102, 164, 6], [70, 120, 18], [8, 14, 7]];
function plantTrees() {
  const TREES = 3200, trees = new THREE.InstancedMesh(treeGeo(), new THREE.MeshStandardMaterial({ color: 0x24402a, roughness: 1 }), TREES);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), treeCol = new THREE.Color();
  for (let i = 0, n = 0; n < TREES && i < 40000; i += 1) {
    const dense = i % 3 === 0, x = dense ? 55 + r() * 45 : (r() - 0.5) * 640, z = dense ? 90 + r() * 70 : -260 + r() * 720;
    if (valleyF(x, z) > 0.3 || Math.hypot(x, z) < 34 || KEEP_CLEAR.some(([a, b, rad]) => Math.hypot(x - a, z - b) < rad)) continue;
    const s = 0.7 + r() * 0.9; m4.compose(V(x, H(x, z) - 0.3, z), q.identity(), sc.set(s, s * (0.8 + r() * 0.6), s)); trees.setMatrixAt(n, m4);
    trees.setColorAt(n, treeCol.setHSL(0.33 + r() * 0.06, 0.35, 0.18 + r() * 0.1)); n += 1;
  }
  trees.castShadow = true; scene.add(trees);
}
plantTrees();

export const castle = makeCastle(); scene.add(castle);
export const keepFlag = new THREE.Mesh(flagGeometry(4.2, 2.9), waveMaterial(new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.7, emissive: 0x200000 }), timeU, 0.22));
scene.add(keepFlag);
export { MAT };
