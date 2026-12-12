# @shikoai/web

The ShikoAi web app: Next.js (App Router) with Tailwind CSS, mobile first, in Shqip and English. No sign-up.

## The flow

One page, in a dark studio look (a deep navy stage in a rounded frame, a blue-to-violet accent and logo, red only for problems, a rail on wide screens with the logo, "New video" and **Your videos**):

1. **Front page.** A cinematic one-page front (`prompt-step.tsx`), top to bottom:
   - **Hero**: the three real showcase montages play side by side behind it (one on phones; posters only with reduced motion), a "Free · no sign-up" label, the headline FROM ONE IDEA / TO A FINISHED VIDEO, and the **prompt bar**: the box (Enter sends, Shift+Enter is a new line), the **Length** chip (15, 20 or 30 s, the most the video may last; arrows, Enter and Escape work), two chips that only state what every video gets (9:16 · 1080p, voice · music · captions; hidden on phones), the **microphone** and send. Three idea chips under it fill the box.
   - **Speaking instead of typing**: the microphone uses the browser's own speech recognition (`src/lib/use-speech-input.ts`), in `sq-AL` or `en-US` after the page language. The words appear in the box live, after what was typed, up to the 3000-letter limit; nothing sends by itself. Pressing the mic again, typing, sending or switching the language stops it. A refused microphone shows one line under the box. Browsers without speech recognition (Firefox) get no mic button.
   - **How it works**: three numbered steps.
   - **What every video gets**: four rows, each with real ShikoAi output (`src/lib/feature-media.ts`, `public/features/`): the caption file of a made video, a montage in a phone frame, four scene stills, the real loudness shape of a soundtrack.
   - **Made with ShikoAi**: three videos ShikoAi really made (`src/lib/showcase.ts`, `public/showcase/`); a tap opens the full video with the prompt it came from and "Make one like this".
   - **Questions**: short answers about what is true today (free on a shared daily limit, no account, length, time, languages, facts).
   The header is clear over the hero and becomes a dark blurred bar once the page scrolls; on the front page it has "Make a video", which goes back to the prompt bar. The front page's texts live in `src/lib/landing-*.ts`.
2. **Progress.** The video's title (or the prompt), a moving progress bar with the time left ("About 2 min left", from typical step times in `src/lib/progress.ts`), the six steps as plain sentences (ticked, running, waiting; the scenes step names the place being built), the scene stills as soon as the shot check takes them (a tap opens one big in the scene viewer: arrows or the arrow keys go through them, Escape or a tap outside closes), the hook, and the place in line when another video is being made. The page can be left: the video keeps going.
3. **Result.** The player, **Download**, **Copy caption** (description, hashtags and sources: sources never go on the video), "Make another video" and "Try again" (same prompt).

**Your videos** (the rail, wide screens): every video started in this browser, newest first (at most 30, kept in `localStorage` under `shikoai.videos`, `src/lib/my-videos*.ts`), with a small picture, the title or prompt and its state (being made, failed, or the day). A tap opens it again, being made or finished; × takes it off the list (the video stays on the server). Videos still being made are checked every 6 s in the background, and when the page is opened again while the newest one is still being made, it opens that one.

At the bottom of every page: **About**, **Privacy** (`/about`, `/privacy`, texts in the messages) and the source code. Link previews (WhatsApp, Instagram, X) use `src/app/opengraph-image.jpg` with the title and description from `layout.tsx`; set `NEXT_PUBLIC_SITE_URL` to the public address so the image link is absolute.

The page's own language is the SQ/EN switch in the header (kept in `localStorage`); videos are in English. Every error is explained in both languages from its code (`src/lib/messages-*.ts`). A refused prompt shows the reason; a used-up free Gemini quota says "Free daily limit reached, try again tomorrow".

## Route handlers

The page calls the pipeline only through these (server code; the API keys never reach the browser):

| Route | Does |
| --- | --- |
| `POST /api/videos` `{ prompt, seconds? }` | Validates with core's `VideoRequestSchema` (400 `INVALID_INPUT` otherwise), queues the job, answers `202 { jobId }` at once |
| `GET /api/videos/<jobId>` | `JobView` (`src/lib/job-view.ts`): status, the six steps (`todo`, `doing`, `done`), place in line, title, hook, the place being built, the scene stills' links, error, video and caption links |
| `GET /api/videos/<jobId>/stills/<round>-<n>` | One scene still (PNG) from the shot check |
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
src/app/                 the page, About and Privacy, layout, icon, share image and the route handlers (app/api/...)
src/components/          app-shell (frame, open video), app-rail and my-video-row (Your videos), app-header (logo, language, Make a video), prompt-step (the front page), front-hero, hero-reel, prompt-bar, prompt-box (box, send), mic-button, length-picker, idea-chips, how-it-works, feature-rows, feature-pictures, front-faq, section-title, showcase, showcase-player, shiko-flow, making-panel, make-progress, progress-parts and scene-viewer (waiting screen), close-button, video-result, error-note, site-footer, info-page, ui (buttons)
src/lib/                 browser-safe logic: messages (sq, en) and the front page's texts (landing-*), the real media the front page shows, API client, job view and steps, progress and time left, Your videos (list, store, background follow), speech to text (spoken-prompt, speech-recognition, use-speech-input), hooks
src/server/              server-only: the video maker, the job queue, job views, error responses
next.config.ts           compiles the workspace packages and loads the root .env
```

## Notes for whoever changes this

- `next.config.ts` loads the root `.env` with `forceReload`: Next has already loaded (and cached) the env of `apps/web`, so a plain second call would skip the root file.
- Code that runs inside Next must not use `new URL(".", import.meta.url)` or `require.resolve("pkg/...")`: Turbopack bundles both, and the paths stop existing. Packages use `path.dirname(fileURLToPath(import.meta.url))` and plain file lookups instead.

## Plan

- Supabase for the `video_jobs` table and video storage, replacing the in-memory queue and the local `output/` folder.
- A daily limit per visitor before this runs on a public server (the free Gemini quota is shared).
