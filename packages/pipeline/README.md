# @shikoai/pipeline

Connects every step into one flow: prompt → facts → script → voice → places → shots → checked stills → MP4 + caption. It moves a `VideoJob` through `queued`, `researching`, `writing`, `voicing`, `designing`, `directing`, `building`, `checking`, `rendering`, then `done` or `failed`.

## makeVideo

```ts
import { createShikoVideoMaker } from "@shikoai/pipeline";

const maker = createShikoVideoMaker({ geminiApiKey, firecrawlApiKey, kokoroPython, outputDir: "output", cacheDir: ".cache" });
const made = await maker.makeVideo({ prompt: "The Battle of Torvioll", seconds: 30 }, { onEvent: (e) => console.log(e.type) });
made.job.status;  // "done" or "failed"; made.job.error has the step and a code
made.videoPath;   // output/<jobId>.mp4
made.captionPath; // output/<jobId>-caption.txt
```

1. **researching**: the director classifies the prompt (factual or fiction, or refuses it); the researcher finds facts and sources (none for fiction).
2. **writing**: the director writes the script from the facts only; claims the facts don't back become legends.
3. **voicing**: Kokoro reads the spoken lines with word timings. Too long for the length → the director shortens the script once.
4. **designing**: the director builds the video's places (1–4) from the kit's parts. It starts together with the voice (both need only the script), so the two waits overlap; a script the voice step shortened is designed again. A design that can't be used → the ready sets; out of quota → the job fails.
5. **directing**: the director picks one shot per beat from the kit's menu plus the places (`manifestWithPlaces`). An answer that can't be used → `fallbackShots` (the places' establishing and orbit moves, or a rotation of the kit's surest shots).
6. **building**: the composition is written to `output/<jobId>/`.
7. **checking**: stills at the middle of each shot, measured (blank or washed out → the set's safe camera; the title void is black on purpose and is left alone, then the fallback shot; on a place: establishing, then `title-void`) and reviewed by the director on contact sheets (keep, move, replace, or rebuild a place: designed again once, then its shots go to `title-void`), up to 2 rounds. The second round takes stills of and reviews only the shots the first round changed, and is skipped when nothing changed.
8. **rendering**: the code-made score and effects, the silent render, the mix at −14 LUFS, the check of the MP4; then the caption file (description, hashtags, then sources or "Alternate history / fiction.").

`maker.sceneStills(jobId)` lists the PNG stills of the newest check round that covers every shot, which is the first round since later rounds only hold the changed shots (`output/<jobId>/stills-<n>/frame-*.png`, in shot order; `[]` before the check or for an id that isn't a UUID). The web app shows them while the video is still being made.

The video lasts the voice plus 0.6 s, at least 10 s and at most the asked length. `makeVideo` never throws for a failed step; the record `output/<jobId>.json` is saved either way.

### Clean architecture

- `src/make-video.ts` only orchestrates, against the ports from core (`Director`, `Researcher`, `VoiceMaker`, `ScoreMaker`, `CompositionBuilder`, `VideoRenderer`, `VideoJobStore`). Its tests use fakes for all of them.
- `src/check-loop.ts`, `src/shot-fixes.ts`, `src/caption-text.ts` and `src/job-run.ts` are the pieces it uses.
- `src/shiko-video-maker.ts` is the composition root: the only file that wires the real adapters (Gemini director, Firecrawl research with its cache, Kokoro voice, code score, scene kit, HyperFrames render + FFmpeg mix, the JSON job store). Without a Firecrawl key the search finds nothing.

## CLI

```sh
pnpm make-video "The Battle of Torvioll" --seconds 30 [--verbose]   # prints each step with the time, then the files
pnpm kit:check [set|all] [mood]                                     # stills of every camera, fails on a bad frame
pnpm kit:check places [fixture]                                     # stills of the built-place fixtures
```

Needs `GEMINI_API_KEY` in the root `.env` (`FIRECRAWL_API_KEY`, `GEMINI_MODEL`, `KOKORO_PYTHON` optional), FFmpeg and Chrome.
