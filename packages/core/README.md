# @shikoai/core

The shared domain language of ShikoAi: prompt → script → voice → shots → video. Every other package depends on this one, and this one depends on nothing in the repo.

## What lives here

| File | Exports |
| --- | --- |
| `src/video-request.ts` | `VideoRequest` (`{ prompt: 3–3000 chars, seconds: 10–30, default 30 }`), `PROMPT_LETTERS`, `VIDEO_SECONDS`, `VIDEO_FRAME` (1080×1920, 30 fps), `SAFE_BAND` (where text may sit) |
| `src/research.ts` | `Research` (`{ kind: factual \| fiction, facts, sources }`), `Fact`, `Source` |
| `src/script.ts` | `Script` (`title`, `hook`, `lines` with `display` and `spoken` text, `claims` marked `fact` or `legend`, `mood`, `caption` with description, hashtags and sources, `fiction`), `MOODS`, `spokenWordBudget(seconds)`, `countSpokenWords` |
| `src/timing.ts` | `WordTiming`, `Segment`, `VoiceTrack` (the voice file, its words and length) |
| `src/kit-manifest.ts` | `KitManifest`: the scene kit's sets, cameras, safe camera, moods, actors, overlays and fallback shot, its `parts` library and the `moves` of a built place, as the director reads it |
| `src/scene-recipe.ts` | `ScenePlan` / `Place` / `PlaceItem`: the places Gemini designs from parts and shapes (flat items, repeats, motions), `PLACE_LIMITS`, `scenePlanSchemaFor(manifest)`, `manifestWithPlaces` (each place becomes a set: the moves as cameras, `establishing` safe, its sky as the mood, `options.target` = `center` + item ids) |
| `src/shot-list.ts` | `Shot` (set, camera, mood, actors, options, cue word, optional overlay), `ShotList` (4–14 shots), `shotListSchemaFor(manifest)`, `kitProblems`, `StillVerdict` / `StillReview` (the director's verdict per still) |
| `src/shot-timing.ts` | `timeShots(shots, words, seconds)`: each shot starts on its cue word; `CueNotFoundError` |
| `src/video-job.ts` | `VideoJob`, the record saved as `output/<jobId>.json`; `VIDEO_JOB_STEPS` (`researching`, `writing`, `voicing`, `designing`, `directing`, `building`, `checking`, `rendering`); `VideoJobStatus` (`queued`, the steps, `done`, `failed`); `VideoJobError` with a code (`REFUSED`, `QUOTA`, `INVALID_REPLY`, `VOICE`, `SCORE`, `RENDER`, `SETUP`) |
| `src/video-errors.ts` | `RefusedError`, `QuotaError` (`QUOTA_MESSAGE`: "Free daily limit reached, try again tomorrow"), `InvalidReplyError`, `VoiceTooLongError` |
| `src/video-making.ts` | The ports: `Researcher`, `Director` (classify, write, shorten, direct, review), `VoiceMaker`, `ScoreMaker`, `CompositionBuilder`, `VideoRenderer` (render and stills), `VideoJobStore` |

Each type is inferred from a Zod schema (`z.infer`), so the schema is the single source of truth. Parse every Gemini reply, request body and saved record with it.

## Rules

- No I/O, no SDKs, no environment variables. Only types, schemas, constants and pure functions.
- Ports live here. Adapters (`audio`, `director`, `research`, `scenes`, `renderer`) implement them, and `@shikoai/pipeline` depends only on the ports.

## Scripts

```sh
pnpm --filter @shikoai/core typecheck
```
