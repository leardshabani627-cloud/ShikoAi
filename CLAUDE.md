# ShikoAi

ShikoAi is a web app that turns a prompt ("The Battle of Torvioll", "What if Rome never fell") into a finished vertical video (9:16, 1080×1920) of up to 30 seconds, with a voice, captions, music, effects and 3D scenes, plus a caption package (description, hashtags, sources) for the post.

## Pipeline

```
prompt
  → Gemini classifies it (factual / fiction) or refuses it      (packages/director)
  → Firecrawl finds facts and sources (factual only)            (packages/research)
  → Gemini writes the script; unbacked claims become legends    (packages/director)
  → Kokoro speaks it with word timings                          (packages/audio)
  → Gemini designs the places from the kit's parts              (packages/director)
  → Gemini picks shots from the 3D scene kit                    (packages/director)
  → the composition is built                                    (packages/scenes)
  → stills are checked and reviewed, bad shots fixed            (packages/renderer + director)
  → code-made music and effects, HyperFrames render, FFmpeg mix (packages/audio + renderer)
  → the user watches, downloads, copies the caption             (apps/web)
```

`packages/pipeline` runs these steps in order (`makeVideo`) and moves a `VideoJob` through `researching`, `writing`, `voicing`, `designing`, `directing`, `building`, `checking`, `rendering`, then `done` or `failed`. `output/<jobId>.mp4`, `output/<jobId>.json` (every input) and `output/<jobId>-caption.txt` are saved. Sources go in the caption only, never on the video.

## Stack

Node 22+, TypeScript (strict), pnpm workspaces, Next.js App Router + Tailwind CSS, HyperFrames (render), three.js + GSAP (scenes), Kokoro (local voice, Python), FFmpeg, Firecrawl JS SDK, Google Gen AI SDK (Gemini), Zod (validation), Vitest (tests), ESLint. Supabase is planned for jobs and storage.

## Repo layout

| Path | Purpose |
| --- | --- |
| `apps/web` | Next.js app: the one-page flow (prompt → progress → player, download, copy caption), route handlers under `src/app/api` |
| `packages/core` | Shared types and Zod schemas: `VideoRequest`, `Research`, `Script`, `VoiceTrack`, `KitManifest`, `ScenePlan`, `ShotList`, `VideoJob`; the ports and typed errors; `timeShots` |
| `packages/research` | Facts and sources (Firecrawl search, 24 h cache) |
| `packages/director` | Gemini: classify, write, shorten, direct, review stills; the claim check |
| `packages/audio` | Kokoro voice with word timings, the code-made score and effects, the FFmpeg mix |
| `packages/scenes` | The 3D scene kit (`kit/`: sets, cameras, moods, actors, timeline; `builder/`: places built from 199 real 3D models and 49 parts with 13 camera moves) and the composition builder |
| `packages/renderer` | HyperFrames render and stills, ffprobe checks |
| `packages/pipeline` | Connects everything: prompt → mp4 (`makeVideo`, the composition root, the `make-video` and `kit:check` commands) |
| `videos/` | Hand-made videos and the Kokoro Python venv (`videos/.venv-tts`). Not part of the app |
| `reference/` | Read-only clones of other projects. Git-ignored, except `NOTES.md` (what we use from each, and how) |
| `output/` | Local renders. Git-ignored |

## Dependency rule

```
core  ←  research, director, audio, scenes, renderer  ←  pipeline  ←  web
```

- `core` depends on nothing in the repo and does no I/O.
- Adapters (`research`, `director`, `audio`, `scenes`, `renderer`) depend only on `core`. They never import each other.
- `pipeline` works against ports (interfaces) defined in `core`. Only its composition root imports the adapters.
- `web` calls `pipeline` from server code only. It never imports an adapter directly.

## Commands

Run from the repo root.

| Command | Does |
| --- | --- |
| `pnpm install` | Install all workspaces |
| `pnpm dev` | Start the web app on http://localhost:3000 (it makes videos in its own process: needs the keys in `.env`, FFmpeg, Chrome and the Kokoro Python) |
| `pnpm build` | Build every package that has a build script (today: the web app) |
| `pnpm test` | Run all Vitest tests once |
| `pnpm lint` | ESLint over the whole repo, including the size rules below |
| `pnpm typecheck` | `tsc --noEmit` in every workspace |
| `pnpm make-video "<prompt>" --seconds 30 [--verbose]` | One command from a prompt to `output/<jobId>.mp4`, `.json` and `-caption.txt`, printing each step with the time |
| `pnpm kit:check [set|all|places] [mood|fixture]` | Stills of every camera of the scene kit (or of the built-place fixtures); fails on a blank or washed-out frame |
| `pnpm voice:sample` / `pnpm score:sample` | Try the Kokoro voice or the code-made score on their own (to `output/`) |

Before calling work done, run `pnpm typecheck`, `pnpm lint` and `pnpm test`, and make sure all three pass.

## Rules

1. **Clean architecture.** Domain types and rules live in `core`. I/O (HTTP, SDKs, files, database) lives in adapters. Dependencies point inward, as in the dependency rule above. Pass clients and keys in, don't reach for globals.
2. **Files under 200 lines.** Enforced by ESLint `max-lines`. Split by responsibility when a file grows.
3. **Functions under 50 lines.** Enforced by ESLint `max-lines-per-function` (test files are exempt).
4. **Domain names.** Name files and functions after what they mean in ShikoAi: `web-researcher.ts`, `script-prompt.ts`, `composition-builder.ts`. Never `utils.ts`, `helpers.ts`, `common.ts`, `misc.ts` or similar.
5. **Early returns.** Handle the error and edge cases first and return. No `else` after `return`, no deep nesting.
6. **Every package has its own README.** Update it when the package's public API or plan changes.
7. **Never commit secrets.** Keys live in `.env` at the repo root (git-ignored). `.env.example` lists the names with empty values. Only `NEXT_PUBLIC_*` values may reach the browser; `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` and `FIRECRAWL_API_KEY` stay on the server.
8. **Validate at boundaries.** Parse every Firecrawl result, Gemini response, request body and database row with a Zod schema from `core`.
9. **Strict TypeScript.** No `any`, no `@ts-ignore`. Prefer types inferred from Zod schemas.
10. **`reference/` is read-only.** Read it to learn, never import from it and never edit it. If code, templates or assets are copied or adapted from it, add an entry to `THIRD_PARTY_NOTICES.md` (project, source URL, license, what was used) in the same change.

## Videos

For any video request, always use the motionforge plugin.
Start with the motion-director skill, and use script-and-hooks, voice-and-timing,
style-library, brand-kit and qa-review as it directs.
Never render before I approve the script and storyboard.
Brand: see brand.json in this folder.

## Conventions

- Workspace packages export TypeScript source (`"exports": { ".": "./src/index.ts" }`). Next compiles them through `transpilePackages` in `apps/web/next.config.ts`; add every new package there.
- Shared dependency versions live in the `catalog:` section of `pnpm-workspace.yaml`.
- TypeScript is pinned to 6.0.x because typescript-eslint does not support TypeScript 7 yet.
- `apps/web/next.config.ts` loads the root `.env`, so there is one env file for the whole repo.
- Video format constants live in `core`: `VIDEO_FRAME` (1080×1920, 30 fps), `VIDEO_SECONDS` (10–30) and `SAFE_BAND`. Don't hard-code them elsewhere.
- The scene kit is plain browser JavaScript in `packages/scenes/kit/`: every frame a pure function of time, seeded randomness only. A new set, camera, part, move or model goes into `kit-manifest.json` too (that is the director's menu) and must pass `pnpm kit:check` (a new part also goes into a fixture in `kit/fixtures/`).
- `KOKORO_PYTHON` in `.env` points at a Python with `kokoro_onnx` and `soundfile` (default `videos/.venv-tts`).
- Gemini API through the official `@google/genai` SDK, free-tier models tried in order: `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite` (the next one when a model is busy or out of quota). `GEMINI_MODEL` in `.env` replaces the list (comma-separated).
- Rendering needs FFmpeg and Chrome on the machine. Run the HyperFrames CLI as `npx hyperframes`.
- Package code also runs inside Next (Turbopack). Never use `new URL(".", import.meta.url)` or a literal `require.resolve("pkg/...")` there; use `path.dirname(fileURLToPath(import.meta.url))` and plain file lookups.
