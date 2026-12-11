# ShikoAi: prompt → video (design)

Date: 2026-12-09 · Status: draft for approval

## Intent and why

ShikoAi changes completely. It is no longer "paste a product link, get a promo video". A person types an idea
("The Battle of Torvioll") and gets a finished vertical video of at most 30 seconds, ready for TikTok, Reels and
Shorts. The video is made the way the owner's own TikTok videos in `videos/` are made by hand: researched facts,
a hook in the first second, a script, a voice, music and effects made in code, 3D scenes built in code (three.js),
word-by-word captions, a check of the stills and a fix, then the render.

The owner posts viral history and "what if" videos and wants anyone to be able to make that kind of video from a
short prompt, with no API key beyond the ones `.env` already has (Gemini, Firecrawl).

## Goals

- One text box. A short prompt is enough; a long one (mood, length, a scene, an ending) is followed.
- Any topic. The scene kit covers the owner's own genres first: history and battles, heroes and famous people
  (silhouettes, never faces), places and cities, "what if" and sci-fi worlds, explainers with numbers, dates and
  maps, games and products. Anything else still gets a video with plainer scenes and strong kinetic text.
- 9:16, 1080×1920, 30 fps, 10–30 s (default 30 s, the user may ask for less).
- English voice (Kokoro, free, local) and English captions, current word in the accent colour.
- A hook on frame 0; a new shot every 2–4 s; movement in every frame; the last shot loops to the first.
- Music, drums, effects and ambience made in code; the voice stays on top; mix normalised to −14 LUFS.
- A caption package with the video: viral description, hashtags, and the sources. Sources never on the video.
- Progress on screen per step; the result plays in the page with Download and Copy caption.
- Every frame checked automatically before the final render: no black frames, no camera inside a wall or the
  ground, no text over the subject, text inside the safe area.

## Non-goals (for now)

- Accounts, sign-up, payments, hosting online. It runs on the owner's laptop, one video at a time, in a queue.
- An Albanian voice (no free one exists); Albanian captions may come later.
- Videos longer than 30 s, square or landscape formats.
- AI video clips (Veo and similar), stock footage, photos from the web.
- Editing a finished video scene by scene in the page.

## Anti-goals (failure even if it "works")

- A fake face for a real person, gore, or a copy of a copyrighted character, game, film or logo.
- Invented facts, numbers or quotes. A claim not found in the research is left out or labelled "legend".
- Black, blank or broken frames (camera inside a wall, a tower or the ground), as happened before the fixes on
  Skanderbeg.
- Flat slideshow videos: a still picture with text is not a shot.
- Sources, URLs or "according to" text on the video itself.

## Constraints

- Brain: Gemini through `@google/genai` with the existing free-tier model order and fallback
  (`gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`; `GEMINI_MODEL` overrides). Free quota is
  limited per day, so a video must use few requests: about 6–10 (research summary, script, shot list, caption,
  1–2 still reviews).
- Research: Firecrawl search and scrape with the existing `FIRECRAWL_API_KEY` (credits are limited; cache 24 h).
- Voice: Kokoro (Apache-2.0) in the Python venv, `am_onyx` by default, word timings from letter weights per line
  as in `videos/*/audio/make_voice.py`. Albanian place names keep a `[display|spoken]` pair.
- Render: HyperFrames CLI (`npx hyperframes`) with Chrome and FFmpeg on the machine. Snapshots for the check.
- Laptop: Intel UHD graphics, 32 GB RAM, no GPU. Target under 6 minutes from prompt to MP4 for 30 s.
- Repo rules from `CLAUDE.md`: clean architecture and the dependency rule, files under 200 lines, functions under
  50, domain names, early returns, Zod at every boundary, strict TypeScript, README per package, secrets only in
  `.env` and only on the server, `reference/` read-only, `THIRD_PARTY_NOTICES.md` for anything copied.

## Approaches

1. **Gemini directs from a scene kit (chosen).** A kit of ready, tested 3D sets, actors, moods, cameras and
   overlays is built once. Gemini returns a shot list as JSON (validated by Zod) that only names kit parts and
   their settings; code turns it into the HyperFrames composition. Gemini looks at stills and returns fixes as
   JSON (another camera, another set, move the text). Reliable, cheap in requests, close to hand-made quality
   inside the kit's genres. Chosen by Claude; the owner left the how to Claude.
2. Gemini writes all three.js and HTML code per video. Most freedom, but long 3D code from a free model breaks
   often (black frames, crashes), which is the anti-goal.
3. Text-and-template videos only. Reliable but flat: the "cheap" look the owner rejected.

## Decided by the owner

- ShikoAi becomes prompt → video; the product-link flow is removed (2026-12-09).
- Gemini is the brain (free key already in `.env`), not a paid Claude key and not a local model.
- Max 30 s. Short prompts are enough; detailed prompts are followed.
- Any topic; English voice; caption text with sources; no sign-up at first; old link code deleted.

## Design

### Flow

```
prompt
  → research   Firecrawl search + scrape → facts with source URLs           (packages/research)
  → write      Gemini: hook, script lines [display|spoken], caption, claims (packages/director)
  → voice      Kokoro: voice.wav, words.json, segments.json                (packages/voice)
  → direct     Gemini: shot list from the kit, cued to spoken words        (packages/director)
  → score      code-made music, drums, effects from the mood and hit cues  (packages/score)
  → build      kit + shot list + cues → HyperFrames composition            (packages/scenes)
  → check      snapshot each shot → layout check → Gemini looks → fixes    (pipeline loop, max 2 rounds)
  → render     HyperFrames MP4, FFmpeg mix and mux, −14 LUFS                (packages/renderer)
  → done       output/<jobId>.mp4, <jobId>.json, <jobId>-caption.txt
```

Job steps (`VideoJob` in core): `researching`, `writing`, `voicing`, `directing`, `building`, `checking`,
`rendering`, then `done` or `failed`. Every step is a port in core; `pipeline` orchestrates; the composition root
wires the adapters. Expected failures never throw; they end the job as `failed` with a typed code and a message
the page can show.

### Core types (packages/core)

- `VideoRequest`: `{ prompt: string (3–500 chars), seconds?: 10..30 }`.
- `Research`: facts `{ text, sourceUrl }[]`, `sources { title, url }[]`.
- `Script`: `hook` (frame-0 text), `lines { display, spoken }[]`, `claims { text, status: "sourced" | "legend" }[]`,
  `caption { description, hashtags[], sources[] }`, `mood`.
- `ShotList`: shots `{ id, cueWord, cueAfterLine, set, setOptions, actors[], camera, mood, letterbox, overlay? }`;
  every value an enum or bounded number from the kit's manifest, so an unknown part fails validation instead of
  rendering black.
- `CheckReport` per shot: `ok | fix { camera? , set? , overlayPosition? , reason }`.
- `VideoJob` and events for the steps above.

### Scene kit (packages/scenes)

Static ES modules under `packages/scenes/kit/`, copied into each job's composition folder:

- Engine: `mf-three` helpers, the frame loop `draw(t)`, sky shader with sun glow and stars, moods (sunset, haze,
  fog, day, battle, night, dawn, summer, winter, storm, gold, neon, space), weather (snow, rain, dust, smoke,
  fire, mist, embers), letterbox, grain, vignette.
- Sets (each with named, pre-tested camera moves): `valley` (mountains, valley, forest), `castle` (on a peak),
  `camp` (tents, cannons), `battlefield`, `ridge-rider` (the hook/loop silhouette), `stone-hall`, `candle-room`,
  `museum-case`, `city-square`, `modern-city` (towers, neon, traffic lights), `globe` (country highlight and arcs),
  `map-table`, `space` (planet, ship), `studio` (object turntable for products and games), `title-void`.
- Actors: infantry block, cavalry column, hero silhouette (helmet, cape, banner), crowd, banners and flags
  (flag colour and emblem from options), people silhouettes, objects (helmet, sword, cannon, crown, phone, car,
  coin), birds.
- Overlays: hook, date tag, big number counter, name tag, legend stamp, "WAIT." beat, end card, captions.
- A `kit-manifest.json` lists every set, its camera moves, actors and options; it is the menu Gemini sees and
  the source of the Zod enums.
- Each camera move is pre-checked in tests: snapshot every set × move at start, middle, end and assert the frame
  is not near-black, not one flat colour, and that the subject's projected box is inside the frame. This is what
  removes the Skanderbeg-style "camera inside the tower" failures before any user sees them.
- Code reused from `videos/skanderbeg` and `videos/adem-jashari` (owner's own work) and three.js (MIT), GSAP;
  licences recorded in `THIRD_PARTY_NOTICES.md`.

### Director (packages/director, replaces packages/copywriter)

- Prompts: `script-prompt.ts` (facts in, script out; rules: hook on frame 0, 55–75 words for 30 s, numbers as
  spoken, no invented facts, "legend" for unconfirmed, silhouettes for real people, no gore), `shot-prompt.ts`
  (kit manifest + timed words in, shot list out; a cut every 2–4 s, pattern break every ~10 s, last shot =
  first shot's set and camera), `review-prompt.ts` (stills + shot list in, fixes out).
- Gemini structured output with the JSON Schema from the Zod schema; replies re-parsed with Zod; one repair
  retry on a parse error; model fallback as today.
- A claim check: every number and date in the script must appear in the research facts, else it is removed or
  marked legend before the voice is made.

### Voice (packages/voice) and score (packages/score)

- Voice: runs the Kokoro Python script with the lines; returns `voice.wav`, word timings and segments; the
  script is trimmed or sped (max 1.15×) until it fits the requested length.
- Score: a parameterised Python generator from `make_music.py`: mood → choir/pad, drums, motif; hit cues
  (impacts, cannon, thunder, whoosh before cuts, heartbeat, silence before a "WAIT" beat) from the shot list.
  Writes music.wav, sfx.wav and `hits.js` for flashes.

### Check (pipeline)

1. Layout check (HyperFrames lint + the existing text and safe-area checks in renderer).
2. Snapshot every shot at its middle; automatic image checks (near-black, flat, blown-out).
3. Gemini review of the contact sheet → fixes applied to the shot list → rebuild → repeat once more at most.
4. If a shot still fails, it is replaced by the kit's safe fallback for that set (a pre-tested wide move).

### Web (apps/web)

One page, English and Albanian UI as today:

```
What should your video be?
[ The Battle of Torvioll                      ]
Tip: add a mood, a length (max 30 s) or a scene you want to see.
[ Make my video ]
✓ Facts ✓ Script ✓ Voice ● Scenes ○ Check ○ Render
▶ player   [ Download ]   caption text [ Copy ]
```

Routes: `POST /api/videos` (prompt, seconds) → jobId; `GET /api/videos/[jobId]` → job view;
`GET /api/videos/[jobId]/file` → MP4. One job at a time; later requests wait in a queue with their place shown.

### Removed

`packages/scraper`, the product types and schemas, `packages/scenes/styles/{clean,bold,luxury}`, the product
editor, photo picker, style picker and link step in the web app, `pnpm scrape*`, `pnpm copy`,
`render:samples|styles|platforms`. `CLAUDE.md`, package READMEs and `.env.example` are rewritten for the new
product.

## Calls made by Claude (check these)

- **Fiction prompts** ("what if Rome never fell"): research is skipped, the claim check is off, and the caption
  says it is alternate history / fiction.
- **Refused prompts:** sexual content, hate against a group, gore, and claims that attack a real living person.
  The page says why in one line. History, war and politics as history are allowed.
- **No ShikoAi watermark** on the video in this version; the end card says "Follow for more" with the topic.
- **When the free Gemini quota is used up**, the job fails with "Free daily limit reached, try again tomorrow".
- **Kokoro location** comes from `KOKORO_PYTHON` in `.env` (today `videos/.venv-tts`).
- **History:** finished videos stay in `output/`; the page shows only the current one (no gallery yet).

## Left to the builder

- Exact kit module boundaries and how options map to geometry; which sets ship in the first slice.
- Prompt wording and few-shot examples for Gemini; how many review rounds are worth the quota (1 or 2).
- Queue implementation (in-process is enough for one laptop).
- Commands: `pnpm make-video "<prompt>"` for the CLI; kit preview and kit check commands.

## Suggested order of work (for the plan)

1. Core types and the new job steps; remove the product flow.
2. Voice and score adapters from the existing scripts, with tests.
3. Kit slice 1: engine, moods, `ridge-rider`, `valley`, `castle`, `battlefield`, `title-void`, overlays; the
   per-set camera check.
4. Director: script, shot list, claim check.
5. Builder + check loop + render + mix; `pnpm make-video` end to end.
6. Web page.
7. Kit slices 2–3: city, globe, map, space, studio, rooms; then hardening on 20 real prompts.
