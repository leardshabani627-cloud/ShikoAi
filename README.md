<div align="center">

# ShikoAi

**From one prompt to a finished vertical video.**

Type an idea like *"The Battle of Kosovo, 1389"* or *"What if Rome never fell"*.
ShikoAi writes the script, voices it, builds the 3D scenes, scores it and renders a 9:16 video of up to 30 seconds,
plus the description, hashtags and sources for the post.

*Shiko* is Albanian for *watch*.

![Node 22+](https://img.shields.io/badge/node-22%2B-3c873a)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Next.js](https://img.shields.io/badge/Next.js-App%20Router-000000)
![Gemini](https://img.shields.io/badge/Gemini-director-8b7cf6)
![three.js](https://img.shields.io/badge/three.js-3D%20scenes-049ef4)
![Tests](https://img.shields.io/badge/tests-Vitest-6e9f18)

<img src="docs/images/videos.jpg" alt="Three frames from videos ShikoAi made: the Kosovo flag in Pristina, a castle at the Field of Blackbirds, and Skanderbeg's flag in 1468" width="720">

</div>

---

## What it does

| You give | You get |
| --- | --- |
| A prompt, up to 3000 characters (about 500 words) | `output/<jobId>.mp4`: 1080×1920, 30 fps, 10–30 s, with voice, captions, music, effects and 3D scenes |
| A length: 15, 20 or 30 s | `output/<jobId>-caption.txt`: a description, hashtags and the sources, ready to post |
| | `output/<jobId>.json`: every input and decision, so a video can be traced and rebuilt |

**Honest by design.** Facts for factual prompts come from web research. Any claim the research doesn't back is shown on screen as **LEGEND**. Sources go in the caption, never on the video. Fiction ("what if…") is marked as fiction.

**Every scene is built for its prompt.** Gemini designs the places from a kit of 49 low-poly parts and simple shapes: a café, a launch pad, a city square. A camera then flies through them with 13 camera moves. Ready-made medieval sets are only a fallback.

## The web app

<img src="docs/images/welcome.jpg" alt="The ShikoAi welcome page: How can I help?, three idea cards, a length menu and the prompt box" width="100%">

A single page in Albanian and English: write a prompt (or pick an idea card), choose the length, watch the progress, then play, download and copy the caption.

<img src="docs/images/showcase.jpg" alt="The Made with ShikoAi section with three video cards" width="100%">

The **Made with ShikoAi** section shows three real videos it made. Each one opens in a player with the prompt it came from and a *Make one like this* button. The full videos are in [`apps/web/public/showcase/`](apps/web/public/showcase/).

## How a video is made

```mermaid
flowchart LR
  P([Prompt]) --> C[Classify<br/>factual · fiction · refuse]
  C --> R[Research<br/>Firecrawl, factual only]
  R --> S[Script<br/>unbacked claims → legend]
  C --> S
  S --> V[Voice<br/>Kokoro + word timings]
  V --> D[Design places<br/>from the kit's parts]
  D --> SH[Pick shots]
  SH --> B[Build the<br/>composition]
  B --> Q[Check stills<br/>fix bad shots]
  Q --> M[Score, effects,<br/>render, mix]
  M --> O([MP4 + caption])
```

| Step | Package | What happens |
| --- | --- | --- |
| Classify | `director` | Gemini decides whether the prompt is factual or fiction, or refuses it |
| Research | `research` | Firecrawl finds facts and sources (factual prompts only; cached for 24 h) |
| Write | `director` | Gemini writes the script; the claim check turns unbacked claims into legends |
| Voice | `audio` | Kokoro speaks it locally, with a timing for every word |
| Design | `director` + `scenes` | Gemini designs 1–4 places from the kit's parts; slight number slips are fixed, unknown parts dropped |
| Direct | `director` | Gemini picks a shot (set, camera move, mood) for each line |
| Build | `scenes` | The HyperFrames composition: three.js scenes, GSAP text, captions cued to the voice |
| Check | `renderer` + `director` | Stills are checked for blank or washed-out frames, Gemini reviews them, bad shots are redone |
| Render | `audio` + `renderer` | Code-made music and effects, HyperFrames render, FFmpeg mix and checks |

A `VideoJob` moves through `researching → writing → voicing → designing → directing → building → checking → rendering`, then `done` or `failed`.

## Quick start

### Requirements

- **Node.js 22.13+** and **pnpm** (the version is pinned in `package.json`)
- **FFmpeg** on your `PATH`
- **Google Chrome** (HyperFrames renders in it)
- **Python** with `kokoro-onnx`, `numpy` and `soundfile`, plus the Kokoro model files `kokoro-v1.0.onnx` and `voices-v1.0.bin` in `~/.cache/kokoro`
- A **Gemini API key** (the free tier works: <https://aistudio.google.com/apikey>)
- Optional: a **Firecrawl API key** for research. Without it, videos are made from widely known facts, and anything unsure is told as legend.

### Set up

```bash
pnpm install
cp .env.example .env        # then fill in the keys
```

| Variable | Needed | Used for |
| --- | --- | --- |
| `GEMINI_API_KEY` | yes | The director: classify, write, design, direct, review |
| `GEMINI_MODEL` | no | Models to try in order, comma-separated (default: the free Flash models, next one when busy) |
| `FIRECRAWL_API_KEY` | no | Research and sources for factual prompts |
| `KOKORO_PYTHON` | no | Path to the Python with Kokoro (default `videos/.venv-tts`) |

Keys stay in `.env` on the server and are never sent to the browser.

### Run

```bash
pnpm dev                                              # web app on http://localhost:3000
pnpm make-video "The Battle of Kosovo, 1389" --seconds 30 --verbose   # or straight from the terminal
```

## Commands

| Command | Does |
| --- | --- |
| `pnpm dev` | Start the web app on http://localhost:3000 |
| `pnpm make-video "<prompt>" --seconds 30 [--verbose]` | Prompt → `output/<jobId>.mp4`, `.json` and `-caption.txt`, printing each step with its time |
| `pnpm kit:check [set\|all\|places] [mood\|fixture]` | Stills of every camera in the scene kit or of the built-place fixtures; fails on a blank or washed-out frame |
| `pnpm voice:sample` / `pnpm score:sample` | Try the Kokoro voice or the code-made score on their own |
| `pnpm test` | All Vitest tests |
| `pnpm lint` | ESLint, including the file and function size rules |
| `pnpm typecheck` | `tsc --noEmit` in every workspace |
| `pnpm build` | Build the web app |

## Project layout

```
apps/
  web/            Next.js app: the one-page flow and the API routes
packages/
  core/           Domain types and Zod schemas, ports, typed errors (no I/O)
  research/       Facts and sources (Firecrawl, 24 h cache)
  director/       Gemini: classify, write, design, direct, review; the claim check
  audio/          Kokoro voice, code-made score and effects, FFmpeg mix
  scenes/         The 3D scene kit (49 parts, 13 camera moves) and the composition builder
  renderer/       HyperFrames render and stills, ffprobe checks
  pipeline/       makeVideo: connects every step; the CLI commands
```

Each package has its own README with its public API: [core](packages/core/README.md) · [research](packages/research/README.md) · [director](packages/director/README.md) · [audio](packages/audio/README.md) · [scenes](packages/scenes/README.md) · [renderer](packages/renderer/README.md) · [pipeline](packages/pipeline/README.md) · [web](apps/web/README.md)

### Architecture

```
core  ←  research, director, audio, scenes, renderer  ←  pipeline  ←  web
```

- `core` depends on nothing and does no I/O.
- Adapters depend only on `core` and never on each other.
- `pipeline` works against ports defined in `core`; only its composition root wires in the real adapters.
- `web` calls `pipeline` from server code only.

Every Gemini and Firecrawl reply and every request body is checked with a Zod schema from `core`. A bad Gemini reply gets one repair request that quotes what was wrong.

## Tech stack

TypeScript (strict) · pnpm workspaces · Next.js App Router · Tailwind CSS · Gemini (`@google/genai`) · Firecrawl · Kokoro (local voice) · three.js · GSAP · HyperFrames · FFmpeg · Zod · Vitest · ESLint

## Contributing

Before calling work done, run all three and make sure they pass:

```bash
pnpm typecheck && pnpm lint && pnpm test
```

House rules, all enforced or checked in review:

- Files under 200 lines, functions under 50 (ESLint).
- Name files and functions after what they mean in ShikoAi (`script-prompt.ts`, `composition-builder.ts`), never `utils.ts` or `helpers.ts`.
- Early returns, no `any`, no `@ts-ignore`.
- A new kit part, set, camera or move goes into `kit-manifest.json` and must pass `pnpm kit:check`.
- Code or assets taken from other projects are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Never commit secrets: keys live only in `.env`.

## Roadmap

- Supabase for jobs, storage and accounts
- More parts and camera moves in the scene kit
- More voices and languages

## Credits

Built with [three.js](https://threejs.org) (MIT), [GSAP](https://gsap.com), [HyperFrames](https://www.npmjs.com/package/hyperframes), [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), [Gemini](https://ai.google.dev) and [Firecrawl](https://firecrawl.dev). Details and licenses are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

No license has been chosen yet, so all rights are reserved by the author.
