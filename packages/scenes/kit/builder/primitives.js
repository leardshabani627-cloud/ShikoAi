// Shapes, materials and text for built places. Shapes are unit-sized with their base at y = 0 and are scaled
// to the item's size. Materials are cached by colour and finish; text is drawn on a canvas in the kit's fonts.
import * as THREE from "three";

const UNIT = {
  box: () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  cylinder: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 28).translate(0, 0.5, 0),
  cone: () => new THREE.ConeGeometry(0.5, 1, 28).translate(0, 0.5, 0),
  sphere: () => new THREE.SphereGeometry(0.5, 28, 18).translate(0, 0.5, 0),
  torus: () => new THREE.TorusGeometry(0.4, 0.1, 14, 40).translate(0, 0.5, 0),
  pyramid: () => new THREE.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0),
  plane: () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0.03, 0),
};
const geoCache = new Map(), matCache = new Map();

/** A mesh of one of core's SHAPES, `size` = [width, height, depth] in metres. */
export function shapeMesh(name, size = [4, 4, 4], material = mat()) {
  if (!geoCache.has(name)) geoCache.set(name, (UNIT[name] ?? UNIT.box)());
  const mesh = new THREE.Mesh(geoCache.get(name), material);
  mesh.scale.set(size[0], name === "plane" ? 1 : size[1], size[2]);
  mesh.castShadow = name !== "plane"; mesh.receiveShadow = true;
  return mesh;
}

/** A material for a colour and finish: matte, metal, glass or glow (lit from within). */
export function mat(color = "#b8b2a6", finish = "matte") {
  const key = `${color}|${finish}`;
  if (matCache.has(key)) return matCache.get(key);
  const c = new THREE.Color(color);
  const m = finish === "metal" ? new THREE.MeshStandardMaterial({ color: c, metalness: 0.85, roughness: 0.3 })
    : finish === "glass" ? new THREE.MeshStandardMaterial({ color: c, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.5 })
    : finish === "glow" ? new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.3), emissive: c, emissiveIntensity: 1.6, roughness: 0.6 })
    : new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0.02 });
  matCache.set(key, m);
  return m;
}

/** Text on a transparent (or coloured) canvas, fitted to its width, as a texture with its aspect ratio. */
export function textTexture(text, { color = "#ffffff", bg = null, weight = 800, family = "Inter", w = 1024, h = 256 } = {}) {
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  const g = canvas.getContext("2d");
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  let size = Math.round(h * 0.72);
  g.font = `${weight} ${size}px "${family}", sans-serif`;
  const width = g.measureText(text).width;
  if (width > w * 0.9) { size = Math.floor(size * (w * 0.9) / width); g.font = `${weight} ${size}px "${family}", sans-serif`; }
  g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + size * 0.04);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}

/** A flat panel showing `text`, `width` metres wide, standing on its bottom edge, facing +z. */
export function textPanel(text, width, options = {}) {
  const texture = textTexture(text, options), height = width / 4;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: !options.bg, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.y = height / 2;
  return mesh;
}
