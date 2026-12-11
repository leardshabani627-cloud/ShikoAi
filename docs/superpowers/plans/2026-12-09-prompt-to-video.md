# ShikoAi Prompt → Video Implementation Plan (slice 1: end to end)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the product-link app with prompt → finished ≤30 s vertical video (facts, script, Kokoro voice, code-made score, three.js scenes from a tested kit, captions, still check, render), from the CLI and the web page.

**Architecture:** `core` holds the new domain types, Zod schemas and ports. New adapters `research` (Firecrawl), `director` (Gemini: script, shot list, still review), `voice` (Kokoro via Python), `score` (Python generator); `scenes` becomes the 3D kit plus the composition builder; `renderer` gains snapshots, mixing and the 10–30 s check. `pipeline` orchestrates `makeVideo(prompt)` with a check-and-fix loop; `apps/web` becomes one prompt page.

**Tech Stack:** Node 22, TypeScript (strict), pnpm workspaces, Zod, Vitest, `@google/genai`, `@mendable/firecrawl-js` (already in scraper), HyperFrames CLI, three.js + GSAP in the kit, Python 3 with `kokoro_onnx`, `numpy`, `soundfile` (venv `videos/.venv-tts`), FFmpeg.

**Spec:** `docs/superpowers/specs/2026-12-09-prompt-to-video-design.md`

**Out of this plan (next plans):** kit slices 2–3 (`modern-city`, `globe`, `map-table`, `space`, `studio`, `stone-hall`, `candle-room`, `museum-case`, `city-square`, `camp`), Albanian captions, accounts, hosting.

## Global Constraints

- Video: 9:16, 1080×1920, 30 fps, 10–30 s (default 30), English voice and captions.
- Hook text on frame 0; a cut every 2–4 s; last shot uses the first shot's set and camera (loop).
- Captions: chunks of ≤4 words broken at punctuation, current word in the accent `#e41e20`, caption zone top 1390 px.
- Mix: music −13.5 dB with sidechain under the voice, effects −15 dB; normalised to −14 LUFS, true peak −1.5 dBTP.
- Gemini: models `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite` in order (`GEMINI_MODEL` overrides); next model on 404/429/503; about 6–10 requests per video.
- Sources only in the caption package, never on the video. No faces for real people (silhouettes). No gore. Unconfirmed claims removed or labelled "legend".
- Refuse: sexual content, hate against a group, gore, claims attacking a real living person (one-line reason).
- Free quota used up → job fails with code `QUOTA` and message "Free daily limit reached, try again tomorrow".
- Repo rules: files < 200 lines, functions < 50 lines, domain names (no utils/helpers), early returns, Zod at every boundary, no `any`/`@ts-ignore`, README per package, keys only in `.env` and only on the server, `THIRD_PARTY_NOTICES.md` for copied code.
- Every task ends with `pnpm typecheck`, `pnpm lint` and `pnpm test` passing.

## Review Focus

1. **Gemini returns a shot that names a set, camera or actor the kit doesn't have** → the shot list fails Zod validation and one repair request is made; if that fails too, the safe fallback shot list (`ridge-rider` + `title-void`) is used, never a black frame. Test in Task 7 and Task 9.
2. **The script is longer than the requested seconds** → voice speed rises up to 1.15×, then the director is asked once to cut; the final video is never over 30 s. Test in Task 2 and Task 9.
3. **A prompt with Albanian or other non-ASCII names (Krujë, Niš, Gjergj)** → captions show the display form with the diacritics, HTML-escaped, and the voice reads the spoken form. Test in Task 6.
4. **Firecrawl finds nothing or is out of credits** → for a factual prompt the job continues with Gemini's own knowledge but every number and date becomes "legend" or is removed, and the caption says sources were not found. Test in Task 8.
5. **A still keeps failing after the review rounds** → that shot is swapped for its set's `safe` camera move, and the job still finishes. Test in Task 9.

---

## File Structure

```
packages/core/src/
  video-request.ts      VideoRequest, refusal reasons
  research.ts           Research, Fact, Source
  script.ts             Script, ScriptLine, Claim, CaptionPackage, Mood
  timing.ts             WordTiming, Segment, VoiceTrack
  kit-manifest.ts       KitManifest type + shotListSchemaFor(manifest)
  shot-list.ts          Shot, ShotList (generic), StillFix, StillReview
  video-job.ts          REWRITTEN: steps researching…rendering, events, VideoJob
  video-making.ts       REWRITTEN: ports (Researcher, ScriptWriter, ShotDirector, StillReviewer,
                        VoiceMaker, ScoreMaker, CompositionBuilder, SceneCamera, VideoFinisher, VideoJobStore)
packages/research/      NEW  firecrawl-researcher.ts, fact-pick.ts, research-cache.ts
packages/director/      NEW (replaces copywriter) gemini-model.ts, script-prompt.ts, shot-prompt.ts,
                        review-prompt.ts, claim-check.ts, refusal.ts, director.ts
packages/voice/         NEW  python/speak.py, kokoro-voice.ts, word-timing.ts, display-spoken.ts
packages/score/         NEW  python/score.py (+ python/score_parts.py), score-spec.ts, code-score.ts
packages/scenes/
  kit/                  NEW  engine.js, sky.js, moods.js, weather.js, actors.js, props.js, overlays.css,
                        sets/{ridge-rider,valley,castle,battlefield,title-void}.js, kit-manifest.json,
                        vendor/ (three, gsap, mf-three, fonts, grain.png)
  src/                  REWRITTEN composition-builder.ts, caption-chunks.ts, overlay-html.ts, kit-files.ts
  scripts/kit-check.ts  NEW  snapshots every set × camera, fails on black/flat/blown frames
packages/renderer/src/  + snapshot.ts, frame-stats.ts, audio-mix.ts; render.ts duration 10–30 s
packages/pipeline/src/  REWRITTEN make-video.ts, check-loop.ts, shiko-video-maker.ts; scripts/make-video-cli.ts
apps/web/src/           prompt-step.tsx, make-progress.tsx, video-result.tsx (caption + copy), server/*
DELETED                 packages/scraper, packages/copywriter, scenes/styles, core product/copy/style/platform
                        files, old pipeline scripts, web product components
```

---

### Task 1: Core domain types and ports

**Files:**
- Create: `packages/core/src/{video-request,research,script,timing,kit-manifest,shot-list}.ts` with tests next to each
- Rewrite: `packages/core/src/video-job.ts`, `packages/core/src/video-making.ts`, `packages/core/src/index.ts`
- Keep for now (deleted in Task 11): product, copy, style, platform files, re-exported under their old names so old packages still compile

**Interfaces (Produces):**
- `VideoRequestSchema = z.object({ prompt: z.string().trim().min(3).max(500), seconds: z.int().min(10).max(30).default(30) })`
- `FactSchema {text, sourceUrl}`, `ResearchSchema {kind: "factual"|"fiction", facts: Fact[], sources: {title,url}[]}`
- `MoodSchema = z.enum(["sunset","haze","fog","day","battle","night","dawn","summer","winter","storm","gold"])`
- `ScriptLineSchema {display: string, spoken: string}`; `ClaimSchema {text, status: "sourced"|"legend"}`;
  `CaptionPackageSchema {description, hashtags: string[] (3–15), sources: {title,url}[]}`;
  `ScriptSchema {title, hook (≤60 chars), lines: ScriptLine[] (2–12), claims, caption, mood, fiction: boolean}`
- `WordTimingSchema {w, s, e, line}`, `SegmentSchema {start, end, text}`, `VoiceTrack {wavPath, words, segments, durationSeconds}`
- `KitManifest = { sets: Record<string, { cameras: string[]; safeCamera: string; moods: Mood[]; actors: string[]; options: Record<string, {min:number,max:number}|string[]> }>; overlays: string[] }`
- `shotListSchemaFor(manifest): z.ZodType<ShotList>`: each shot `{ cueWord: string, cueLine: int ≥1, set ∈ keys, camera ∈ set.cameras, mood ∈ set.moods, actors ⊆ set.actors, options, letterbox: boolean, overlay?: {kind ∈ overlays, text ≤40, sub? ≤60} }`; refine: first shot has `cueLine 1`, `cueLine` never decreases, 5–14 shots.
- `StillFixSchema = discriminatedUnion("kind", [{kind:"ok"}, {kind:"camera", camera}, {kind:"set", set, camera}, {kind:"overlay", position:"top"|"middle"}])`; `StillReviewSchema {shots: {index, fix, reason}[]}`
- `VIDEO_JOB_STEPS = ["researching","writing","voicing","directing","building","checking","rendering"]`; `VideoJobErrorSchema {step, code?: "REFUSED"|"QUOTA"|"INVALID_REPLY"|"RENDER"|"VOICE"|"SCORE", message}`; `VideoJob {id, status, createdAt, request: VideoRequest, events, title?, caption?, video?: RenderedVideoFile, error?}`
- Ports in `video-making.ts`:
  `Researcher.research(prompt): Promise<Research>` · `ScriptWriter.write(req, research): Promise<Script>` (throws `RefusedError`, `QuotaError`) · `ShotDirector.direct(script, voice, manifest): Promise<ShotList>` · `StillReviewer.review(sheetPng, shots): Promise<StillReview>` · `VoiceMaker.speak(lines, {maxSeconds, dir}): Promise<VoiceTrack>` · `ScoreMaker.compose(shots, voice, mood, dir): Promise<{musicPath, sfxPath, hits: Record<string, number[]>}>` · `CompositionBuilder.build(input, dir): Promise<string>` · `SceneCamera.stills(sceneDir, times, outDir): Promise<{sheetPath, framePaths, blank: number[]}>` · `VideoFinisher.finish({sceneDir, voicePath, musicPath, sfxPath, seconds, outPath}): Promise<RenderedVideoFile>` · `VideoJobStore` (unchanged)
- Typed errors in core: `RefusedError(reason)`, `QuotaError()`, `InvalidReplyError(details)`.

- [ ] **Step 1: Write failing tests** `video-request.test.ts` (`"ab"` rejected; `seconds` 31 rejected; default 30), `shot-list.test.ts` with a two-set manifest fixture: unknown set rejected, camera of another set rejected, 4 shots rejected, valid list accepted; `video-job.test.ts`: event order schema accepts researching→…→done.
- [ ] **Step 2: Run** `pnpm vitest run packages/core` → FAIL (modules missing).
- [ ] **Step 3: Implement** the files above. `shotListSchemaFor` builds `z.enum` from `Object.keys(manifest.sets)` and checks camera/mood/actors per set with `superRefine`.
- [ ] **Step 4: Run** `pnpm vitest run packages/core` → PASS; `pnpm typecheck` passes (old packages still compile via kept files).
- [ ] **Step 5: Commit** `feat(core): prompt-to-video domain types, shot list schema and ports`

### Task 2: Voice adapter (Kokoro)

**Files:**
- Create: `packages/voice/{package.json,README.md,tsconfig.json}`, `python/speak.py`, `src/{display-spoken,word-timing,kokoro-voice,index}.ts`, tests
- Modify: `apps/web/next.config.ts` (transpilePackages), `.env.example` (`KOKORO_PYTHON=`; when empty the composition root uses `videos/.venv-tts/Scripts/python.exe` if it exists, else the job fails at voicing with code `VOICE` and "Kokoro is not installed")

**Interfaces:**
- Consumes: `ScriptLine`, `VoiceTrack`, `WordTiming`, `Segment` (Task 1)
- Produces: `createKokoroVoice({ python: string, modelsDir?: string }): VoiceMaker`; pure `tokensOf(line: ScriptLine): {w: string, weight: number}[]`; `timeWords(lines, lineSpans: {start,end}[]): {words, segments}`
- `speak.py` contract: stdin JSON `{lines: string[] (spoken), voice: "am_onyx", speed: number, pauses: number[], leadIn: 0.25, out: dir}`; writes `voice.wav` (24 kHz mono) and prints JSON `{spans: [{start,end}], duration}` to stdout. Port `voiced_span` and joining from `videos/skanderbeg/audio/make_voice.py`.

- [ ] **Step 1: Failing tests** `word-timing.test.ts`: `tokensOf({display:"Krujë, Albania.", spoken:"Krooyuh, Albania."})` gives two tokens with display text `Krujë,` and `Albania.`; `timeWords` over one span 1.0–3.0 puts the first word start at 1.0 and the last end at 3.0, words strictly increasing. `kokoro-voice.test.ts` with a fake runner: speed starts at 1.05 and is raised by 0.05 per retry up to 1.15 until `duration ≤ maxSeconds − 0.4`; above that throws `VoiceTooLongError`.
- [ ] **Step 2: Run** `pnpm vitest run packages/voice` → FAIL.
- [ ] **Step 3: Implement.** Weights: letters of the spoken word + 1.5 (as in make_voice.py); a display word paired with a multi-word spoken form shares the spoken weight evenly. Pauses: 0.35 s between lines, 0.8 s before a line whose display is a single word ending in "." (the "WAIT." beat), 1.2 s after the last. The process runner is injected (`runPython(args, stdin) → stdout`) so tests don't need Python.
- [ ] **Step 4: Run** tests → PASS. Manual: `pnpm --filter @shikoai/voice speak:sample` writes `output/voice-sample/voice.wav` with "The boy they stole came back for revenge." (needs `KOKORO_PYTHON`).
- [ ] **Step 5: Commit** `feat(voice): Kokoro voice with display/spoken word timings`

### Task 3: Score adapter (music and effects in code)

**Files:**
- Create: `packages/score/{package.json,README.md,tsconfig.json}`, `python/score.py`, `python/score_parts.py`, `src/{score-spec,code-score,index}.ts`, tests

**Interfaces:**
- Consumes: `ShotList`, `VoiceTrack`, `Mood`
- Produces: `scoreSpecFor(shots: ShotList, voice: VoiceTrack, mood: Mood, seconds: number): ScoreSpec`; `createCodeScore({ python }): ScoreMaker`
- `ScoreSpec = { seconds, mood, cuts: number[], hits: {t, kind: "impact"|"boom"|"thunder"|"clash"|"roar"|"whoosh"}[], heartbeat?: {from,to}, silence: {from,to}[], drums: {from,to,bpm}[] }`
- `score.py` contract: stdin JSON ScoreSpec + `out`; writes `music.wav`, `sfx.wav` (48 kHz); stdout `{hits: {boom: number[], thunder: number[]}}`. Port `pad, tom, drums, pluck, flute, heart, hooves, clash, roar, boom, whoosh` from `videos/skanderbeg/audio/make_music.py` into `score_parts.py`; chords per mood in a table.

- [ ] **Step 1: Failing tests** `score-spec.test.ts`: a whoosh 0.25 s before every cut except t=0; a shot with overlay kind `wait` makes a silence from its cue −0.25 to the next cue −0.15; mood `battle` gets drums from the first cut to the end; no hit later than `seconds − 0.2`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** (pure spec builder; runner injected as in Task 2).
- [ ] **Step 4: Run** → PASS. Manual: `pnpm --filter @shikoai/score score:sample` writes 30 s music.wav/sfx.wav.
- [ ] **Step 5: Commit** `feat(score): code-made music and effects from the shot list`

### Task 4: Scene kit slice 1 and the kit check

**Files:**
- Create: `packages/scenes/kit/` as in File Structure; `packages/scenes/scripts/kit-check.ts`; `packages/scenes/src/kit-manifest.test.ts`
- Source to port: `videos/skanderbeg/scenes/main/{props,world,shots}.js`, `videos/adem-jashari/scenes/main/*` (owner's work), vendor files from `videos/skanderbeg/scenes/main/assets/`
- Modify: `THIRD_PARTY_NOTICES.md` (three.js MIT, GSAP licence, Cinzel/Inter OFL, mf-three from the motionforge plugin)

**Interfaces:**
- Produces: `kit/kit-manifest.json` matching `KitManifest`. Sets and cameras for slice 1:
  - `ridge-rider`: cameras `push-in`, `crane-out`, `low-side`; safe `push-in`; moods sunset, dawn, night, storm, gold; actors hero, birds, banner.
  - `valley`: `aerial-drift`, `army-flyover`, `low-march`, `hill-watch`; safe `aerial-drift`; actors infantry, cavalry, banners, hero, tents.
  - `castle`: `orbit-aerial`, `gate-push`, `wall-top`, `crane-rise`, `siege-wide`; safe `orbit-aerial`; options `flag: ["albanian-eagle","red","none"]`.
  - `battlefield`: `behind-hero`, `charge-side`, `clash-wide`, `turn-around`; safe `clash-wide`; actors infantry, cavalry, hero, fire, smoke.
  - `title-void`: `push`; safe `push`; moods all; actors embers.
  - overlays: `date`, `number`, `name`, `legend`, `wait`, `big-word`.
- Runtime contract (inside the composition): `window.SHOTS` (validated ShotList with `t` and `end` filled in), `window.WORDS`, `window.SEGMENTS`, `window.HITS`; `engine.js` exports `startKit()` which builds every set used and draws `draw(t)` per HyperFrames seek. Every camera is a function `(u, ctx) → {pos, look}` written relative to the set's terrain (`G(x,z,up)`), never absolute heights.

- [ ] **Step 1: Failing test** `kit-manifest.test.ts`: the manifest parses with Task 1's `KitManifest` schema; every set's `safeCamera` is in its `cameras`; every camera named in the manifest exists as an export in its set file (read the file text, match `cameras: { name(`).
- [ ] **Step 2: Run** → FAIL. **Step 3: Port** the Skanderbeg world into sets: the terrain `H(x,z)` with Krujë as the peak (the fixed version), castle, hero, armies, weather, sky; one module per set, each under 200 lines.
- [ ] **Step 4: `pnpm kit:check`** builds one composition per set × camera (3 s each, start/middle/end stills via `npx hyperframes snapshot`) and fails when a still is near-black (mean luma < 12), flat (luma std < 6) or blown (mean > 240). Run it; fix cameras until it prints `all N camera moves OK`. Commit the contact sheet to `packages/scenes/kit/kit-check.jpg` for the README.
- [ ] **Step 5: Run** `pnpm vitest run packages/scenes` → PASS. **Commit** `feat(scenes): 3D scene kit slice 1 with camera checks`

### Task 5: Renderer additions: stills, frame stats, mix, 10–30 s

**Files:**
- Create: `packages/renderer/src/{snapshot,frame-stats,audio-mix}.ts` + tests
- Modify: `packages/renderer/src/promo-format.ts` (duration 10–30 s, rename to `video-format.ts`), `render.ts`, `index.ts`

**Interfaces:**
- Produces: `snapshot(sceneDir, times: number[], outDir): Promise<{framePaths: string[], sheetPath: string}>` (wraps `hyperframes snapshot --at … --no-end`); `frameStats(png): Promise<{meanLuma, stdLuma}>` (ffmpeg `signalstats`); `isBadFrame(stats): boolean` (thresholds from Task 4); `mixAndMux({videoPath, voicePath, musicPath, sfxPath, seconds, outPath}): Promise<void>` (the Global Constraints filter graph, then two-pass loudnorm to −14 / −1.5, then `-c:v copy -c:a aac -b:a 192k -movflags +faststart`).

- [ ] **Step 1: Failing tests:** `buildMixArgs` contains `sidechaincompress=threshold=0.04:ratio=5`, `volume=-13.5dB`, `volume=-15dB`, `atrim=0:30`; `isBadFrame({meanLuma:8,stdLuma:20})` true, `({120,4})` true, `({120,40})` false; format check accepts 30.0 s and rejects 31 s.
- [ ] **Step 2–4:** run → FAIL, implement, run → PASS.
- [ ] **Step 5: Commit** `feat(renderer): stills, frame checks, voice-first mix, 10–30 s videos`

### Task 6: Composition builder (kit + script + timings → HyperFrames folder)

**Files:**
- Rewrite: `packages/scenes/src/{composition-builder,caption-chunks,overlay-html,kit-files,index}.ts`; delete old builder/template files in Task 12
- Test: `composition-builder.test.ts`, `caption-chunks.test.ts`

**Interfaces:**
- Consumes: `Script`, `VoiceTrack`, `ShotList`, hits (Tasks 1–3), kit (Task 4)
- Produces: `buildComposition({script, voice, shots, hits, seconds}, dir): Promise<string>` → copies `kit/` into `dir`, writes `index.html`, `cues.js` (`WORDS`, `SEGMENTS`), `shots.js` (`SHOTS` with `t` = cue word start − 0.2, first `t` = 0, `end` = next `t`), `hits.js`; returns `dir`. `chunkCaptions(words, segments): {words, start, end}[]` (≤4 words, break at `.,!?`, no single-word orphan, skip line 1 because it is the hook, skip a one-word "WAIT."-style line).

- [ ] **Step 1: Failing tests:** hook text appears in `#hook` and is visible at t=0 (GSAP `set` at 0); the display word `Krujë,` appears HTML-escaped once per caption; `<script>` in a prompt-derived title is escaped; shot `t` values strictly increase and the last `end` equals `seconds`; a cue word that isn't in the words fails with `CueNotFoundError`.
- [ ] **Step 2–4:** run → FAIL, implement (port `timeline.js` caption and overlay logic from `videos/skanderbeg/scenes/main/timeline.js` into a generated `timeline.js`), run → PASS; then `npx hyperframes lint` on a built fixture folder → 0 errors.
- [ ] **Step 5: Commit** `feat(scenes): build a HyperFrames composition from script, voice and shot list`

### Task 7: Director (Gemini): script, shot list, review, claim check, refusal

**Files:**
- Create: `packages/director/` (`gemini-model.ts` moved from copywriter with the same fallback, `script-prompt.ts`, `shot-prompt.ts`, `review-prompt.ts`, `claim-check.ts`, `refusal.ts`, `director.ts`, `README.md`) + tests with a fake `ModelClient`

**Interfaces:**
- Produces: `createGeminiDirector(client: GoogleGenAI, {models?}): ScriptWriter & ShotDirector & StillReviewer`; `ModelClient.complete({system, user, images?: string[], schema}): Promise<unknown>`; `checkClaims(script, research): Script` (pure); `QuotaError` when every model answered 429.
- Prompt rules (verbatim in `script-prompt.ts`): hook ≤10 words = first spoken line; 55–75 spoken words for 30 s (scale by seconds); numbers written as spoken in `spoken`, as digits in `display`; `[display|spoken]` for hard names; facts only from the research list, else omit or mark legend; real people as silhouettes; no gore; last line loops to the hook; caption with 8–15 hashtags in English and Albanian and the sources list; set `refused` with a one-line reason for the refuse categories.
- Shot rules (in `shot-prompt.ts`): the kit manifest JSON, the timed words; 1 shot per 2–4 s; a pattern break (`wait`, `number` or `big-word` overlay or a set change) about every 10 s; first shot `ridge-rider` or the set that fits the hook; last shot = first shot's set and camera.

- [ ] **Step 1: Failing tests:** a fake reply with an unknown set triggers exactly one repair request containing the Zod error text; a second bad reply throws `InvalidReplyError`; `checkClaims` turns the claim "1450" into legend when no fact contains "1450" and keeps it when one does; three 429s throw `QuotaError`; a reply `{refused: "gore"}` throws `RefusedError("gore")`; fiction research skips the claim check.
- [ ] **Step 2–4:** run → FAIL, implement, run → PASS.
- [ ] **Step 5: Commit** `feat(director): Gemini script, shot list and still review with claim check`

### Task 8: Research adapter (Firecrawl)

**Files:**
- Create: `packages/research/` (`firecrawl-researcher.ts`, `fact-pick.ts`, `research-cache.ts`, `README.md`) + tests

**Interfaces:**
- Produces: `createFirecrawlResearcher({apiKey, cacheDir?, classify: (prompt) => Promise<"factual"|"fiction">}): Researcher`. Factual: one search (limit 5, prefer wikipedia.org and .edu/.gov/museum hosts), scrape the top 2 as markdown, `pickFacts(markdown, url)` keeps sentences with a year, a number or a capitalised name (max 40 facts). Fiction: `{kind:"fiction", facts:[], sources:[]}` without calling Firecrawl. Cache 24 h by prompt hash.
- `classify` is the director's cheap call (one request, `fiction` for "what if", alternate history, invented worlds).

- [ ] **Step 1: Failing tests:** a fiction prompt makes zero Firecrawl calls; a Firecrawl error or empty search returns `{kind:"factual", facts:[], sources:[]}` (Review Focus 4); `pickFacts` keeps "On 28 November 1443 he took Krujë." and drops "Read more".
- [ ] **Step 2–4:** run → FAIL, implement, run → PASS. **Step 5: Commit** `feat(research): Firecrawl facts with sources`

### Task 9: Pipeline: makeVideo(prompt) with the check-and-fix loop

**Files:**
- Rewrite: `packages/pipeline/src/{make-video,check-loop,shiko-video-maker,file-job-store,index}.ts`, `scripts/make-video-cli.ts`; tests with fake ports
- Modify: root `package.json` (`make-video` stays; drop `scrape*`, `copy`, `render:*`; add `kit:check`)

**Interfaces:**
- Consumes: every port from Task 1.
- Produces: `createVideoMaker(ports): { makeVideo(request: VideoRequest, {jobId?, onEvent?}): Promise<MadeVideo>, findJob(id) }`; `runCheckLoop({shots, build, stills, review, manifest, rounds: 2}): Promise<ShotList>`; `createShikoVideoMaker({geminiApiKey, firecrawlApiKey, kokoroPython, outputDir, geminiModels?, cacheDir?})`.
- Order: researching → writing (`checkClaims`) → voicing (on `VoiceTooLongError`, ask the writer once to cut to the length, then voice again) → directing → building → checking (stills at each shot's middle; `blank` shots and reviewer fixes applied; after `rounds`, failing shots get `safeCamera`) → rendering (`render` then `mixAndMux`) → done. Writes `<jobId>.mp4`, `<jobId>.json`, `<jobId>-caption.txt` (description, blank line, hashtags, blank line, `Sources:` lines; for fiction "Alternate history / fiction.").
- CLI: `pnpm make-video "The Battle of Torvioll" --seconds 30` prints each step and the output paths.

- [ ] **Step 1: Failing tests:** events come in step order; `RefusedError` ends `failed` with code `REFUSED` and no voice call; `QuotaError` ends with code `QUOTA` and the exact message; a shot reported blank in both rounds ends with its set's `safeCamera` (Review Focus 5); an invalid shot list from the director falls back to the safe list (Review Focus 1); the caption file has no URL in the description part.
- [ ] **Step 2–4:** run → FAIL, implement, run → PASS.
- [ ] **Step 5: Manual end to end:** `pnpm make-video "The Battle of Torvioll"`, `pnpm make-video "What if Rome never fell, in 20 seconds"`, `pnpm make-video "Skanderbeg"`; each finishes under 6 minutes; open the contact sheets; all three play with voice on top.
- [ ] **Step 6: Commit** `feat(pipeline): prompt to video with a still check and fix loop`

### Task 10: Web page: prompt → progress → video + caption

**Files:**
- Create: `apps/web/src/components/prompt-step.tsx`; Rewrite: `shiko-flow.tsx`, `make-progress.tsx`, `video-result.tsx`, `lib/{api-client,job-view,progress,use-make-video-flow,messages-en,messages-sq}.ts`, `server/{video-jobs,video-maker,job-view}.ts`, `app/api/videos/route.ts`, `app/api/videos/[jobId]/route.ts`, `app/api/videos/[jobId]/caption/route.ts` (new, text/plain)
- Delete: `link-step.tsx`, `product-editor.tsx`, `photo-picker.tsx`, `style-picker.tsx`, `video-options.tsx`, `lib/product-draft*.ts`, `lib/product-link.ts`, `app/api/products/`

**Interfaces:**
- `POST /api/videos {prompt, seconds?}` → 202 `{jobId}` (400 `INVALID_INPUT` on schema errors); `GET /api/videos/[jobId]` → `JobView {status, steps: {id, state: "todo"|"doing"|"done"}[], queuePlace?, title?, error?: {code, message}}`; `GET …/file` → MP4; `GET …/caption` → caption text.
- UI copy (en): heading "What should your video be?", tip "Tip: add a mood, a length (max 30 s) or a scene you want to see.", button "Make my video", steps "Facts · Script · Voice · Scenes · Check · Render", result buttons "Download" and "Copy caption". Albanian strings in `messages-sq.ts`.

- [ ] **Step 1: Failing tests:** `job-view.test.ts` maps statuses to the six visible steps (directing+building → "Scenes"); a `REFUSED` error shows its reason; the route rejects a 2-character prompt with 400.
- [ ] **Step 2–4:** run → FAIL, implement, run → PASS.
- [ ] **Step 5: Verify in the browser** (`pnpm dev`, preview tools): type "The Battle of Torvioll", watch the steps advance, the video plays, Download saves it, Copy caption copies the text; screenshot as proof.
- [ ] **Step 6: Commit** `feat(web): one prompt page with progress, player and caption`

### Task 11: Remove the product-link product and rewrite the docs

**Files:**
- Delete: `packages/scraper/`, `packages/copywriter/`, `packages/scenes/styles/`, core `product*`, `promo-copy*`, `copy-writing*`, `style*`, `scene-data*`, `brand-color*`, `currency*`, `price-format*`, `platform*` (move the 9:16 safe area constants into `safe-area.ts`), old pipeline scripts (`copy-cli`, `render-*`, `sample-verification`), old scenes src files
- Modify: `apps/web/next.config.ts` transpilePackages (`core, director, research, voice, score, scenes, renderer, pipeline`), `pnpm-workspace.yaml`, `.env.example` (Firecrawl: facts for videos; Gemini: the director; `KOKORO_PYTHON`), `CLAUDE.md` (product description, pipeline, repo layout, commands), every package `README.md`, `THIRD_PARTY_NOTICES.md`

- [ ] **Step 1:** Delete, then `pnpm install`, `pnpm typecheck`, `pnpm lint`, `pnpm test` → all pass with no reference to `Product`, `styleId` or `scrape` left (`grep -r "Product\b\|styleId\|scrape" packages apps --include=*.ts*` prints nothing).
- [ ] **Step 2:** Rewrite `CLAUDE.md` Pipeline as the design's flow diagram and the Commands table (`dev`, `build`, `test`, `lint`, `typecheck`, `make-video "<prompt>" [--seconds N]`, `kit:check`).
- [ ] **Step 3: Commit** `chore: remove the product-link flow; docs for prompt to video`
