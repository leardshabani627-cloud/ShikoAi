# Gemini-built scenes: ShikoAi builds whatever the prompt asks for

Date: 2026-12-09 · Branch: `prompt-to-video` · Builds on: `2026-12-09-prompt-to-video-design.md`

## Intent

Today ShikoAi picks every shot from five hand-made medieval sets, so "What if Rome never fell" and "the Battle of Kosovo" look the same: riders, castles, hills. The owner wants ShikoAi to **build every scene the prompt asks for**: Prishtina, a stadium, Mars, a Roman forum, a laboratory, a chart of numbers. That has to work without any paid service and without the owner in the loop.

Success: for any prompt, the shots show places and things that belong to that topic, they read clearly on a phone, and the video still comes out in one run, with no human help, in under ~8 minutes.

## Goals

- Gemini designs the places of each video as a **scene recipe** (JSON), and the kit turns the recipe into a three.js scene.
- Any topic: cities, nature, space, sea, sport, science, history of any era, interiors, data.
- The recipe is validated (Zod) and checked on stills like today's shots; bad places are redesigned once, then replaced by a safe place.
- The five medieval sets stay as **ready places**: the director may still pick them when they fit (a medieval battle).

## Non-goals

- Photo-real images or AI image generation (that was option 2; not now).
- Real maps or real building plans: landmarks are stylised approximations built from parts.
- Recognisable real people: people are generic figures (clothing colour, pose), never a likeness.
- Brand logos (house rule); national flags are allowed.

## Anti-goals (a failure even if it runs)

- Gemini writing raw JavaScript that runs in the render browser (unsafe, fragile).
- Scenes that are blank, washed out or an unreadable heap of boxes reaching the final video.
- Cameras that end up inside objects or looking at nothing.
- Making each video slower than ~8 minutes on this laptop.

## Approaches considered

1. **Gemini builds 3D scenes from a recipe** (chosen by the owner). Gemini writes structured data only: ground, sky, parts from a library, primitives, groups, motions. The kit builds it. Cameras come from a fixed set of moves aimed at a named object, so Gemini never writes camera coordinates. Free, safe, deterministic. The look is stylised low-poly, not real photos.
2. Free AI images with parallax per shot: wider coverage and more real-looking, but depends on an image quota that is unknown and may cost money.
3. Gemini writes three.js code directly: the most freedom, but unsafe and too often broken.

## The design

### 1. Scene recipe (in `core`, `src/scene-recipe.ts`)

A video has **1–4 places**. Each place:

| Field | Content |
| --- | --- |
| `id` | `place-1` … |
| `about` | one sentence (what the viewer should recognise) |
| `ground` | `{ kind: grass \| sand \| snow \| rock \| water \| asphalt \| floor \| lunar \| mars \| none, color? }`, with optional `hills: 0–1` |
| `sky` | a mood (the existing ones plus `space`, `studio`, `neon`, `noon`) |
| `items` | up to 80 entries (below) |

An **item** is one of:

- a **part** from the library: `{ part, id?, at: [x, z], y?, rotate?, scale?, color?, accent?, text?, count? }`;
- a **primitive**: `{ shape: box | cylinder | cone | sphere | torus | pyramid | plane, size: [w, h, d], at, y?, rotate?, color, finish: matte | metal | glass | glow }`;
- a **group** that repeats a part or primitive: `{ group: scatter | row | ring | grid, of: <part or primitive>, count (≤ 400), area or radius or spacing }`.

Limits, checked by the schema: the place spans x and z in −150…150 and y in 0…150; at most 2 000 instances per place; `text` up to 24 characters, at most 6 texts per place; colours are `#rrggbb`. A **motion** may be attached to an item: `spin`, `bob`, `drive` (from `at` to `to`), `rise`, `orbit`, `wave` (flags), `pulse` (glow).

### 2. Parts library (in `kit/builder/parts/`)

About 40 parametric low-poly models, built in code like today's props, each with a one-line `about` for the director. First set: building, skyscraper, house, tower, dome, column, temple, arch, pyramid, monument (obelisk), statue (a generic figure on a plinth), bridge, road, car, bus, tram, plane, rocket, satellite, planet, moon, ship, boat, tree (pine, leafy, palm), rock, mountain range (backdrop), river, lamp post, stadium, goal, ball, flag (stripes or one emblem from a small set: eagle, stars, sun, cross, crescent; plus ready national flags drawn in code, starting with Albania and Kosovo, whose gold outline of the country and six stars are drawn from a simplified shape), person, crowd, rider, tent, fire, desk, screen (with text), book, globe, chart bars (heights from numbers, with labels), sign (text). The existing castle, soldiers, riders and hero are reused as parts.

### 3. Cameras (in `kit/builder/camera-moves.js`)

Every shot names a **place**, a **move** and a **target** item id (or `center`). Moves: `establishing` (wide, high), `push-in`, `pull-out`, `orbit`, `crane-up`, `crane-down`, `fly-over`, `truck-left`, `truck-right`, `low-angle`, `top-down`, `close-up`, `follow` (a moving item). The kit computes the camera path from the target's bounding sphere and the place's bounds, and keeps the camera above the ground and outside every item's bounds. The ready medieval sets keep their own cameras.

### 4. The director's new call: `design`

`Director.design(script, research)` → `ScenePlan` (the places), asked after the script and before `direct`. The prompt gives the parts library (names and `about`), the limits, and rules: one place per distinct setting in the script; build the subject the viewer must recognise first and big; put readable signs/flags only where they help; fiction may be imaginative; real places are approximated, not invented with false details. `direct` then receives the places plus the ready sets, and a shot becomes `{ place or set, move or camera, target, mood, overlay? }`.

### 5. Checking places

- The schema rejects a recipe outside the limits; one repair request quotes the problems (as `askFor` does today).
- Before any still is rendered, the kit builds each place headless and reports problems the schema can't see (an item under the ground, a target that is not there); these go back in the same repair request.
- On the stills, the review may now answer `rebuild` for a place, with a reason. The director redesigns that place once (`Director.redesign(place, reason)`); if it is still bad, its shots move to a **safe place**: the `title-void` set (dark, embers, the title), which always reads.
- A blank or washed-out still follows today's rule, with the safe place as the last step.

### 6. Pipeline

`researching → writing → voicing → designing → directing → building → checking → rendering`. The page's six steps stay; `designing` shows as **Scenes**. One more Gemini call (~20–40 s) per video, plus at most one redesign per bad place. The model resting added today keeps the slow model from costing minutes.

### 7. Rendering cost

Instanced meshes for groups, one shadow-casting light, no more than ~150 k triangles per place. Places are built once per render, not per frame; motions only move matrices. `kit:check` gets recipe fixtures (a city at night, Mars with a rocket, a stadium, a Roman forum, a data chart, a Balkan landscape with flags) and must keep 100% readable stills.

## Constraints (carried over)

Free Gemini tier only; keys only in the root `.env`; Zod at every boundary; core has no I/O; adapters never import each other; files < 200 lines and functions < 50 (kit JS included); seeded randomness only; sources only in the caption; English video; no commits until the owner asks.

## Left to the builder

- Exact geometry and default parameters of each part, as long as each reads at 1080×1920 on a phone.
- The camera-move maths (framing distances, easing) within the rules above.
- Which moods get new sky presets and their colours.
- How the director's prompt teaches the library (examples are allowed; keep it under the model's context comfortably).

## Calls I made (owner, check these)

- 1–4 places per video and 80 items per place: enough for a 30 s video, small enough for Gemini to write reliably.
- Cameras are moves aimed at items, not coordinates: Gemini is poor at 3D coordinates for cameras, good at "orbit the stadium".
- Landmarks are stylised approximations; signs carry names when recognition matters (e.g. the NEWBORN letters in Prishtina).
- The medieval sets stay and are still used when they fit.
