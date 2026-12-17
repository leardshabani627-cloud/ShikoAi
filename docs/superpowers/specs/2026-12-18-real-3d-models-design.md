# Real 3D models in built places

## Why

Scenes are built only from boxes, spheres, cylinders and cones, so a courtroom, a café or a Lapland village looks like a block model. Real models (chairs, cars, trees, people, food, buildings) make the places recognisable and the videos look finished.

## Goals

- Gemini can put real 3D models into a place, the same way it puts parts in today.
- People are real low-poly characters that can stand, walk or wave, not capsules.
- Every frame stays a pure function of time (animations set by time, no clock).
- Renders stay about as fast as now; a video only carries the models it uses.

## Non-goals

- No paid models, no AI-generated models, no account sign-ups.
- The old parts and shapes stay (they're the fallback and still fill gaps such as signs, flags and charts).
- Light, surfaces and camera upgrades are separate work.

## Approaches

1. **Free CC0 packs from Kenney (chosen).** One maker, one consistent low-poly style, CC0 (no credit required, any use), GLB files three.js loads directly. About a dozen packs cover rooms, cities, cars, nature, food, castles, space, boats, Christmas and people.
2. Mix packs from several makers (Kenney, Quaternius, Poly Pizza). More variety, but mixed styles in one shot and mixed licences (some CC-BY need credit). Can be added later for gaps (animals).
3. Generate models with AI per video. Most specific, but paid per video, slow, and unreliable shapes.

## Design

- **Packs:** furniture, city (commercial, suburban), car, nature, food, castle, space, watercraft, holiday, mini characters, animated characters. Downloaded once into a scratch folder outside the repo; only the GLB files that are useful are kept, in `packages/scenes/kit/models/<pack>/`.
- **Catalogue:** `kit-manifest.json` gets a `models` list: name, what it is, real size in metres, and its animations if any. That list is Gemini's menu, like `parts`.
- **Recipe:** a place item gets `kind: "model"`; `placeProblems` rejects unknown models. Repeats of a model are capped so a forest of model trees stays quick to render.
- **Kit:** before the first frame, the place loads the models it uses (the frame loop already waits for a promise), scales each to its real size, base on the ground, facing the camera's front. Colours from the model; `color` tints it when asked. Animated characters play their clip from the shot's start time.
- **Composition:** only the model files a video uses are copied into its folder.
- **Director:** the design prompt lists the models and asks Gemini to prefer them over shapes.
- **Checks:** a new fixture place made of models passes `pnpm kit:check places`; Vitest covers the schema, the catalogue and the copy; one real video end to end.
- **Notices:** `THIRD_PARTY_NOTICES.md` lists each pack (Kenney, kenney.nl, CC0).

## Left to the builder

Which models from each pack make the catalogue, their names and real sizes, and the repeat cap.
