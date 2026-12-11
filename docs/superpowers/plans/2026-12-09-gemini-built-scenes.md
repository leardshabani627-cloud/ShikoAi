# Gemini-built Scenes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gemini designs the places of every video as a validated scene recipe, the kit builds them in three.js, and shots, still checks and fixes work on them exactly as on the ready medieval sets.

**Architecture:** A `ScenePlan` (1–4 places) lives in core. `manifestWithPlaces(manifest, plan)` turns every place into one more `KitSet` (cameras = the generic moves, `options.target` = its item ids), so `Shot`, `kitProblems`, `shotListSchemaFor`, `safeShot`, the review and the fallback all work unchanged. The kit gets a `builder/` runtime that builds a place into its own `THREE.Scene` (like `title-void`) and a parts library. The director gets `design` and `redesign`; the pipeline gets a `designing` step.

**Tech Stack:** TypeScript strict, Zod 4, three.js r170 (browser, in HyperFrames), Gemini via `@google/genai`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-09-gemini-built-scenes-design.md`

## Global Constraints

- Free Gemini tier only; no image generation; keys only in the root `.env`.
- Gemini writes data only, never code that runs in the browser.
- 1–4 places per video; ≤ 80 items per place; ≤ 2 000 instances per place; ≤ 6 texts per place, ≤ 24 characters each; x and z in −150…150, y in 0…150; colours `#rrggbb`; a group's count ≤ 400.
- Moves: `establishing`, `push-in`, `pull-out`, `orbit`, `crane-up`, `crane-down`, `fly-over`, `truck-left`, `truck-right`, `low-angle`, `top-down`, `close-up`, `follow`. Safe move: `establishing`.
- New moods: `space`, `studio`, `neon`, `noon` (added to core's `MOODS`).
- A place that fails twice → its shots go to `title-void` / `push`.
- No brand logos; people are generic figures; national flags allowed (Albania, Kosovo ready).
- Files < 200 lines, functions < 50 (kit JS included); seeded randomness only; Zod at boundaries; core has no I/O; adapters never import each other.
- No commits (standing owner rule); the ledger records progress.

## Review Focus

1. A shot targets an item id the design never created → `kitProblems` names it, the shot list is repaired or replaced (Task 1 test `rejects a target the place doesn't have`).
2. Groups that add up past 2 000 instances → the recipe is rejected with a readable message (Task 1 test `counts group instances against the limit`).
3. A built place renders blank → establishing, then `title-void` (Task 6 test `sends a built place's blank shot to the establishing move, then to title-void`).
4. Sign text with `<`, quotes or emoji → escaped in `data.js`, drawn literally (Task 4 test `escapes place text in data.js`).
5. `design` fails with an unusable reply → the video is made from the ready sets; a quota error still ends the job (Task 6 tests).

---

### Task 1: Scene recipe in core

**Files:**
- Create: `packages/core/src/scene-recipe.ts`, `packages/core/src/scene-recipe.test.ts`
- Modify: `packages/core/src/script.ts` (MOODS), `kit-manifest.ts` (`parts`, `moves`), `shot-list.ts` (verdict `rebuild`), `video-job.ts` (step `designing`, `places`), `video-making.ts` (`Director.design`, `Director.redesign`, `CompositionInput.places`), `index.ts`, `README.md`

**Interfaces:**
- Produces:
  - `PlaceItemSchema` (flat, so Gemini's JSON schema needs no `anyOf`): `{ kind: "part" | "shape", name: string, id?: string (/^[a-z0-9-]{1,24}$/), x, z (−150…150), y (0…150, default 0), rotate (deg, default 0), scale (0.1…20, default 1), size?: [w,h,d] (shapes, each 0.1…300), color?: hex, accent?: hex, finish?: "matte"|"metal"|"glass"|"glow", text?: string ≤ 24, repeat?: { pattern: "scatter"|"row"|"ring"|"grid", count: 2…400, spread: 1…300 }, motion?: { type: "spin"|"bob"|"drive"|"rise"|"orbit"|"wave"|"pulse", toX?, toZ?, speed?: 0.1…5 } }`
  - `GROUND_KINDS` and `PlaceSchema`: `{ id: /^place-[1-4]$/, about: string, ground: { kind, color?, hills: 0…1 default 0 }, sky: Mood, items: PlaceItem[1..80] }`
  - `ScenePlanSchema`: `{ places: Place[1..4] }`, ids unique
  - `scenePlanSchemaFor(manifest: KitManifest)`: adds: part names exist in `manifest.parts`, shape names in `SHAPES`, item ids unique per place, instances (1 or `repeat.count`) ≤ 2 000 per place, texts ≤ 6 per place
  - `SHAPES = ["box","cylinder","cone","sphere","torus","pyramid","plane"]`
  - `manifestWithPlaces(manifest: KitManifest, plan?: ScenePlan): KitManifest`: each place becomes `sets[place.id] = { about, cameras: manifest.moves, safeCamera: "establishing", moods: [place.sky], actors: [], options: { target: ["center", ...item ids] } }`
  - `KitManifest.parts: KitPart[]`, `KitManifest.moves: KitPart[]` (moves must include `establishing`)
  - `StillVerdict.verdict` adds `"rebuild"` (the shot's place is wrong; `reason` says why)
  - `VIDEO_JOB_STEPS`: `researching, writing, voicing, designing, directing, building, checking, rendering`; `VideoJob.places?: ScenePlan`
  - `Director.design(script: Script, research: Research, manifest: KitManifest): Promise<ScenePlan>`; `Director.redesign(place: Place, reason: string, script: Script, manifest: KitManifest): Promise<Place>`
  - `CompositionInput.places?: ScenePlan`

- [ ] **Step 1: Write failing tests** in `scene-recipe.test.ts` with a manifest fixture that has parts `building`, `flag` and the 13 moves:
  - `accepts a small city plan` → `scenePlanSchemaFor(m).safeParse(plan).success === true`
  - `rejects an unknown part` → issue message contains `unknown part "spaceship"`
  - `counts group instances against the limit` → 6 items with `repeat.count: 400` → message contains `2400 instances (max 2000)`
  - `rejects a seventh text` → message contains `7 texts (max 6)`
  - `turns places into sets` → `manifestWithPlaces(m, plan).sets["place-1"]` has `safeCamera "establishing"`, `options.target` = `["center","tower"]`, `moods` = `[plan.places[0].sky]`
  - `rejects a target the place doesn't have` → `kitProblems({ set: "place-1", camera: "orbit", options: { target: "bridge" }, ... }, manifestWithPlaces(m, plan))` → `['set place-1 has no option target="bridge"']`
- [ ] **Step 2:** `npx vitest run packages/core` → FAIL (module missing).
- [ ] **Step 3:** Implement the schemas, `manifestWithPlaces`, and the port/type changes above. Add `parts` and `moves` to `kit-manifest.json` as empty-for-now lists only if Task 3 isn't done: give `moves` its 13 entries now; `parts` gets its entries in Task 3.
- [ ] **Step 4:** `npx vitest run packages/core` → PASS; `pnpm typecheck` shows only the expected errors in director/pipeline/web/audio where the new port members and step are not implemented yet (fixed in Tasks 5–7).

### Task 2: Place runtime in the kit

**Files:**
- Create: `packages/scenes/kit/builder/place.js`, `ground-sky.js`, `primitives.js`, `items.js`, `motions.js`, `camera-moves.js`, `camera-moves.d.ts`; `packages/scenes/src/camera-moves.test.ts`
- Modify: `packages/scenes/kit/engine/main.js` (register `window.PLACES`), `engine/moods.js` (space, studio, neon, noon), `packages/scenes/src/kit-files.ts` (copy `builder/`)

**Interfaces:**
- Consumes: `Place` (Task 1) as plain JSON in `window.PLACES` (`{ places: [...] }` or absent).
- Produces:
  - `buildPlace(place, parts) → { draw(renderer, t, u, shot): true }` (own `THREE.Scene` and camera; `shot.camera` is the move, `shot.options.target` the item id)
  - `cameraMove(move: string, target: { center: [x,y,z], radius: number }, bounds: { min: [x,y,z], max: [x,y,z] }, u: number) → { pos: [x,y,z], look: [x,y,z] }` — pure numbers, no three import
  - `PARTS` registry contract for Task 3: `PARTS[name](item, ctx) → THREE.Object3D`, `ctx = { rng, mat(color, finish), text(str) }`

- [ ] **Step 1: Write failing tests** in `camera-moves.test.ts`: for every move with target `{ center: [0,10,0], radius: 10 }`, bounds `[-50,0,-50]…[50,40,50]`, u ∈ {0, 0.5, 1}: `pos[1] > 0.5`, `distance(pos, center) > radius` (except `close-up` ≥ 0.6 × radius outside the sphere surface: `> radius * 0.6`), `look` within 1.2 × radius of center; `orbit` at u=0 and u=1 differ in angle by ≥ 60°; `push-in` gets closer from u=0 to u=1; `pull-out` gets farther; `crane-up` rises.
- [ ] **Step 2:** `npx vitest run packages/scenes` → FAIL.
- [ ] **Step 3:** Implement `camera-moves.js` (distances from the radius: wide 3.2r, medium 2.2r, close 1.4r; heights from bounds; ease in-out), then `ground-sky.js` (ground plane per kind with optional hills, vertex colours; sky sphere coloured from the mood), `primitives.js` (shape geometries, `mat(color, finish)` with glow = emissive), `items.js` (an item → object; `repeat` → `InstancedMesh` laid out by pattern with the place's seeded rng; bounding sphere per id), `motions.js` (matrix-only motions per type at t), `place.js` (assembles, lights per mood, draws), new moods in `moods.js`, `main.js` registers `SETS[place.id] = buildPlace(place, PARTS)` for each `window.PLACES` place.
- [ ] **Step 4:** `npx vitest run packages/scenes` → PASS; `pnpm lint` clean for the kit.

### Task 3: Parts library

**Files:**
- Create: `packages/scenes/kit/builder/parts/index.js` (registry), `city.js`, `landmarks.js`, `vehicles.js`, `nature.js`, `people.js`, `sport-data.js`, `flags.js`
- Modify: `packages/scenes/kit/kit-manifest.json` (`parts` with one `about` line each)

**Interfaces:**
- Consumes: `ctx` from Task 2; `flagTex` from `engine/props.js` for the Albanian eagle.
- Produces: `PARTS` with exactly these names (each listed in the manifest): `building, skyscraper, house, tower, dome, column, temple, arch, pyramid, monument, statue, bridge, road, lamp-post, sign, car, bus, tram, plane, rocket, satellite, ship, boat, tree-pine, tree-leafy, palm, rock, mountains, river, planet, moon, stars, person, crowd, rider, tent, fire, castle, stadium, goal, ball, desk, screen, book, globe, chart-bars, flag, flag-albania, flag-kosovo`. `item.color` is the main colour, `accent` the second; `text` on `sign`, `screen`, `monument`, `chart-bars` (numbers separated by commas → bar heights); `flag` takes `text` as an emblem name (`eagle, stars, sun, cross, crescent`) and `color`/`accent` as its two stripes. `flag-kosovo`: blue field `#244aa5`, gold simplified outline of Kosovo (≥ 14 points), six white stars in an arc.

- [ ] **Step 1: Write failing test** `kit manifest lists every part the kit draws` in `packages/scenes/src/scene-kit.test.ts`: read `kit/builder/parts/index.js` as text, collect the `PARTS` keys with a regex, expect them to equal `loadKitManifest().parts.map(p => p.name)` (sorted).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement the parts (low-poly, merged geometries, seeded); each reads at 1080×1920.
- [ ] **Step 4:** Run → PASS; lint clean.

### Task 4: Places in the composition, fixtures and kit:check

**Files:**
- Modify: `packages/scenes/src/composition-builder.ts` (`PLACES`; problems checked against `manifestWithPlaces`), `scene-kit.test.ts`
- Create: `packages/scenes/kit/fixtures/{city-night,mars-rocket,stadium,roman-forum,data-chart,balkan-flags}.json` (each a `ScenePlan` of one place)
- Modify: `packages/pipeline/scripts/kit-check.ts` (`kit:check places [fixture]`)

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: `CompositionData.PLACES?: ScenePlan`; `kit:check places` renders every fixture with every move it lists and fails on a bad still; it also fails when a part or move appears in no fixture.

- [ ] **Step 1: Write failing tests:** `escapes place text in data.js` (a sign text `</script><b>"x"` → `data.js` contains `</script>` and no raw `</script>` inside the data); `builds a shot on a built place` (`compositionData` with a plan and a shot `{ set: "place-1", camera: "orbit", options: { target: "tower" } }` does not throw and `PLACES` equals the plan); every fixture parses with `scenePlanSchemaFor(loadKitManifest())`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; write the six fixtures so that together they use every part and every move.
- [ ] **Step 4:** Tests PASS; `pnpm kit:check places` → every still readable; look at the contact sheets and fix parts that don't read (repeat until they do). `pnpm kit:check all` still 19/19.

### Task 5: Director: design, redesign, places in shots and review

**Files:**
- Create: `packages/director/src/design-prompt.ts`
- Modify: `director.ts`, `shot-prompt.ts`, `review-prompt.ts`, `director.test.ts`, `README.md`

**Interfaces:**
- Consumes: Task 1 schemas; `askFor`, `jsonSchemaOf`.
- Produces: `design` (thinking `low`) and `redesign` (thinking `low`) implementing the port; `DESIGN_SYSTEM`, `designUserPrompt(script, research, manifest)`, `redesignUserPrompt(place, reason, script, manifest)`. Shot prompt teaches: for a built place, `set` = place id, `camera` = a move, `options.target` = an item id or `center`. Review prompt: verdict `rebuild` when the place itself doesn't show what the line says.

- [ ] **Step 1: Write failing tests** with the fake model: `design returns a checked plan` (reply with an unknown part, then a fixed reply → one repair, result parses); `redesign keeps the place id` (reply with `id: "place-3"` for `place-1` → result id `place-1`); `review passes rebuild through` (reply verdict `rebuild` → `StillReview` verdict `rebuild`).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. `DESIGN_SYSTEM` rules: one place per distinct setting; the subject the viewer must recognise built first and big, near the centre; 20–60 items; scatter/row/grid for cities, forests, crowds; signs and flags only where they help recognition; real places approximated without invented details; fiction may be imaginative; no logos, no real faces; sky chosen for the mood.
- [ ] **Step 4:** Run → PASS.

### Task 6: Pipeline: designing step and place-aware fixes

**Files:**
- Modify: `packages/pipeline/src/make-video.ts` (step `designing`; manifest with places everywhere; `places` into builds and the record), `check-loop.ts` (rebuild), `shot-fixes.ts` (built place → `title-void`/`push`; `fallbackShots` rotates the places' `establishing`/`orbit` first when there are places), `make-video.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 5.
- Produces: `CheckLoopInput.places?: ScenePlan`, `CheckLoopInput.director: Pick<Director, "review" | "redesign">`, `CheckLoopInput.script: Script`; `CheckLoopResult.places?: ScenePlan`.

- [ ] **Step 1: Write failing tests:** events now include `designing` between `voicing` and `directing`; `makes the video from the ready sets when design can't be used` (design throws `InvalidReplyError` → done, `job.places` undefined); `ends with QUOTA when design is out of quota`; `redesigns a place the reviewer rejects, once` (review says `rebuild` for shot 1 twice → `redesign` called once, then the shot is on `title-void`); `sends a built place's blank shot to the establishing move, then to title-void`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; keep `runSteps` under 50 lines by moving the design step into `design(run, ports, script)`.
- [ ] **Step 4:** `pnpm test` → all PASS.

### Task 7: Web, docs and a real run

**Files:**
- Modify: `apps/web/src/lib/job-view.ts` (`designing → "scenes"`), `server/job-view.test.ts`, `CLAUDE.md`, `packages/scenes/README.md`, `packages/pipeline/README.md`, `packages/core/README.md`

- [ ] **Step 1: Write failing test:** `stepStates("designing")` → `"done done done doing todo todo"`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement and update the docs. **Step 4:** PASS.
- [ ] **Step 5:** Real run: `pnpm make-video "Kosovo's independence, 17 February 2008: Prishtina celebrates" --seconds 20 --verbose`. Expected: a `designing` step, places with Prishtina buildings, the NEWBORN sign and Kosovo flags; look at the contact sheet; fix what doesn't read.
- [ ] **Step 6:** `pnpm typecheck`, `pnpm lint`, `pnpm test` all pass.
