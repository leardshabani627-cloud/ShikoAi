// The sky dome every scene uses: a gradient from horizon to top, a sun with glow, stars, and a lightning flash.
import * as THREE from "three";

const VERTEX = "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }";
const FRAGMENT = `uniform vec3 top, hor, sunCol, sunDir; uniform float glow, stars, flash; varying vec3 vP;
  float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
  void main(){ float y = clamp(vP.y, -0.1, 1.0); vec3 c = mix(hor, top, pow(max(y, 0.0), 0.5));
    float d = max(dot(vP, normalize(sunDir)), 0.0); c += sunCol * (pow(d, 600.0) * 4.0 + pow(d, 24.0) * 0.45 + pow(d, 4.0) * 0.18) * glow;
    vec3 g = floor(vP * 420.0); c += vec3(step(0.9972, h(g)) * smoothstep(0.05, 0.4, vP.y) * stars);
    c = mix(c, vec3(0.85, 0.9, 1.0), flash); gl_FragColor = vec4(c, 1.0); }`;

/** New sky uniforms: set them each frame from a mood. */
export const skyUniforms = () => ({
  top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
  sunCol: { value: new THREE.Color() }, glow: { value: 1 }, stars: { value: 0 }, flash: { value: 0 },
});

/** A sky sphere of `radius` around the origin, drawn behind everything and never fogged. */
export function skyDome(uniforms, radius = 1200) {
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT,
  }));
}
