// The ShikoAi 3D kit's frame loop: every HyperFrames seek draws the shot that is on screen at t. The shot list
// (window.SHOTS, each with t and end), voice timings and score hits are written by the composition builder.
import { onSeek, clamp01 } from "../assets/vendor/mf-three.js";
import { renderer, scene, camera, timeU } from "./world.js";
import { resetActors, poles } from "./actors.js";
import { setTorches, applyEffects } from "./effects.js";
import { MOODS, applyMood, decay, flicker } from "./moods.js";
import ridgeRider from "../sets/ridge-rider.js";
import valley from "../sets/valley.js";
import castle from "../sets/castle.js";
import battlefield from "../sets/battlefield.js";
import titleVoid from "../sets/title-void.js";
import { buildPlace } from "../builder/place.js";
import { PARTS } from "../builder/parts/index.js";
import { loadModels } from "../builder/models.js";

const SETS = { "ridge-rider": ridgeRider, valley, castle, battlefield, "title-void": titleVoid };
// The places Gemini designed for this video, each drawn in its own scene, with the real models they use (loaded first).
const models = loadModels(window.PLACES?.places, window.MODELS);
for (const place of window.PLACES?.places ?? []) SETS[place.id] = buildPlace(place, PARTS, models.looks);
const SHOTS = window.SHOTS, HITS = window.HITS || {};
const lb = document.getElementById("lb");

const shotAt = (t) => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t) i += 1; return SHOTS[i]; };

function draw(t) {
  timeU.value = t;
  const shot = shotAt(t), u = clamp01((t - shot.t) / Math.max(0.001, shot.end - shot.t)), set = SETS[shot.set];
  lb.style.opacity = shot.letterbox ? "1" : "0";
  if (set.draw) { set.draw(renderer, t, u, shot); return; }

  resetActors(); setTorches([]);
  const boom = decay(t, HITS.boom), thunder = shot.mood === "storm" ? flicker(t, HITS.thunder) : 0;
  const flags = set.stage(t, u, shot, boom) || {};
  poles();
  const cam = set.cameras[shot.camera](u, flags, t);
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
  const mood = MOODS[shot.mood];
  applyMood(mood, flags.focus ? flags.focus.clone() : cam.look.clone(), { thunder, boom, camPos: camera.position });
  applyEffects(t, mood, flags);
  renderer.render(scene, camera);
}
onSeek(draw, Promise.all([document.fonts.ready, models.ready]));
