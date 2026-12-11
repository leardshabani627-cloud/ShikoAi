# @shikoai/web

The ShikoAi web app: Next.js (App Router) with Tailwind CSS, mobile first, in Shqip and English. No sign-up.

## The flow

One page, in a dark studio look (a deep navy stage in a rounded frame, a blue-to-violet accent and logo, red only for problems, a slim rail with the logo and "New video" on wide screens):

1. **Prompt.** A glowing star, "Welcome to ShikoAi" and "How can I help?", three idea cards (history, what-if, science; each shows stills from ShikoAi's own 3D kit, `public/cards/`) that fill the box in one tap, a **Length** chip that opens a small menu (15, 20 or 30 s, each with a word for it: the most the video may last; the voice decides the exact length; arrows, Enter and Escape work) and the prompt box at the bottom (Enter sends, Shift+Enter is a new line).
   Below it, **Made with ShikoAi**: three videos ShikoAi really made (`src/lib/showcase.ts`, files in `public/showcase/`: a 540×960 copy with sound, a silent 6 s montage of its best shots that plays while in view, and a poster). A tap opens the full video in a dialog with the prompt it came from and "Make one like this", which puts that prompt in the box.
2. **Progress.** The six steps, ticked off as the server reports them: Facts · Script · Voice · Scenes · Check · Render, a progress bar, the video's title and hook once the script exists, and the place in line when another video is being made.
3. **Result.** The player, **Download**, **Copy caption** (description, hashtags and sources: sources never go on the video), "Make another video" and "Try again" (same prompt).

The page's own language is the SQ/EN switch in the header (kept in `localStorage`); videos are in English. Every error is explained in both languages from its code (`src/lib/messages-*.ts`). A refused prompt shows the reason; a used-up free Gemini quota says "Free daily limit reached, try again tomorrow".

## Route handlers

The page calls the pipeline only through these (server code; the API keys never reach the browser):

| Route | Does |
| --- | --- |
| `POST /api/videos` `{ prompt, seconds? }` | Validates with core's `VideoRequestSchema` (400 `INVALID_INPUT` otherwise), queues the job, answers `202 { jobId }` at once |
| `GET /api/videos/<jobId>` | `JobView` (`src/lib/job-view.ts`): status, the six steps (`todo`, `doing`, `done`), place in line, title, hook, error, video and caption links |
| `GET /api/videos/<jobId>/file[?download=1]` | The MP4, with byte ranges (phones need them to play and seek) |
| `GET /api/videos/<jobId>/caption` | The post text as `text/plain` |

- `src/server/video-maker.ts` builds one `createShikoVideoMaker` from the root `.env`: `GEMINI_API_KEY` (required), `FIRECRAWL_API_KEY` (optional: without it there is no research), `GEMINI_MODEL`, `KOKORO_PYTHON`. A missing key or Kokoro Python is the `SETUP` error.
- `src/server/video-jobs.ts` keeps live jobs in memory and runs them **one at a time** (renders are heavy). A finished job is also read back from `output/<jobId>.json`, so links keep working after a restart.
- The video is made inside the Next server process, so the machine needs FFmpeg, Chrome and the Kokoro Python, like `pnpm make-video`.

## Run

```sh
pnpm dev          # from the repo root, then open http://localhost:3000
```

## Layout

```
src/app/                 the page, layout, icon and the route handlers (app/api/...)
src/components/          app-shell (frame, rail), app-header (logo, language), welcome, idea-cards, prompt-step, prompt-box (box, send), length-picker, showcase, showcase-player, make-progress, video-result, error-note, ui (buttons)
src/lib/                 browser-safe logic: messages (sq, en), API client, job view and steps, progress, hooks
src/server/              server-only: the video maker, the job queue, job views, error responses
next.config.ts           compiles the workspace packages and loads the root .env
```

## Notes for whoever changes this

- `next.config.ts` loads the root `.env` with `forceReload`: Next has already loaded (and cached) the env of `apps/web`, so a plain second call would skip the root file.
- Code that runs inside Next must not use `new URL(".", import.meta.url)` or `require.resolve("pkg/...")`: Turbopack bundles both, and the paths stop existing. Packages use `path.dirname(fileURLToPath(import.meta.url))` and plain file lookups instead.

## Plan

- Supabase for the `video_jobs` table and video storage, replacing the in-memory queue and the local `output/` folder.
- A daily limit per visitor before this runs on a public server (the free Gemini quota is shared).
