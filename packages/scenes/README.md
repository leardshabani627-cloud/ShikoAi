# @shikoai/scenes

The 3D scene kit and the builder that turns a script, its voice timings and a shot list into a HyperFrames composition. It implements the `CompositionBuilder` port from core.

## The kit (`kit/`)

Plain browser JavaScript that HyperFrames runs frame by frame (every frame a pure function of time, seeded randomness only).

| Path | What |
| --- | --- |
| `kit/kit-manifest.json` | The menu the director picks from: sets, their cameras and the safe camera, moods, actors, options, overlays, the fallback shot, the 49 `parts` and 13 `moves` of built places |
| `kit/sets/` | `ridge-rider`, `valley`, `castle`, `battlefield`, `title-void`: one file per set, each with its cameras |
| `kit/engine/` | `main.js` (the frame loop: which shot, letterbox, mood), `actors.js` (riders, soldiers, tents, fires, flags), `moods.js` (sky, light and fog that scale with the camera's distance), `timeline.js` (hook, captions, overlays, counters, flashes, end card) |
| `kit/builder/` | Built places: `place.js` (one three.js scene per place, built on first draw), `camera-moves.js` (13 moves aimed at a target, in "fit" distances so the target fills the 9:16 frame), `ground.js`, `primitives.js` (shapes, materials, text), `items.js` (repeats as instanced meshes), `motions.js`, `parts/` (the parts library) |
| `kit/fixtures/` | Six built places (city at night, Mars launch, stadium, Roman forum, data studio, Balkan flags) that together use every part and move; `pnpm kit:check places` renders them |
| `kit/kit.css` | Fonts, layers, text, captions, the end card |
| `kit/assets/` | three.js, GSAP, mf-three, grain, Cinzel and Inter (see `THIRD_PARTY_NOTICES.md`) |

The ready sets are medieval (hills, a castle, a battlefield). Anything else is built: the director designs 1–4 places per video from the parts (`ScenePlan` in core), `data.js` carries them as `PLACES`, and `main.js` registers each as a set named `place-1`…`place-4`.

## API

```ts
import { createKitBuilder, loadKitManifest } from "@shikoai/scenes";

const manifest = await loadKitManifest();      // parsed with KitManifestSchema
const builder = createKitBuilder();
await builder.build({ dir, script, voice, shots, seconds, hits }); // dir/index.html + kit files + data.js
```

`compositionData` puts the words, caption segments, timed shots, score hits, the hook and the places into `data.js` (`<` escaped); a shot the kit (with this video's places) doesn't have throws.

## Check the kit

```sh
pnpm kit:check            # every camera of every set, sunset mood: renders stills, fails on a blank or washed-out frame
pnpm kit:check castle night
pnpm kit:check places    # every built-place fixture with the moves it lists
pnpm kit:check places stadium
```
