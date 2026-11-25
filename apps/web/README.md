# @shikoai/web

The ShikoAi web app: Next.js (App Router) with Tailwind CSS, mobile first, in Shqip and English. No login yet.

## The flow

One page, five steps:

1. **Link.** Paste a product link (with or without `https://`) → "Lexo produktin / Read product".
2. **Product.** The card shows the photo, name and price as read, and every field is editable: pick another of the shop's photos or paste a photo link, edit the name, the price (`19,99` or `19.99`) and the currency, and (folded away) the description the AI writes from.
3. **Style and platform.** "AI picks" (default) or one of three cards (clean, bold, luxury), each with a looping preview; then TikTok, Reels, Shorts (9:16) or Instagram feed (1:1).
4. **Language.** Shqip or English for the slogan. It follows the page's language until you pick one.
5. **Make video.** A progress bar with the steps (in line, writing the slogan, putting the video together, done), then the player, the slogan, **Download**, "make another version" (same product, other options) and "another product".

The page's own language is the SQ/EN switch in the header (kept in `localStorage`). Every error is explained in both languages from its code (`src/lib/messages-*.ts`), with the technical detail folded away.

## Route handlers

The page calls the pipeline only through these (server code; the API keys never reach the browser):

| Route | Does |
| --- | --- |
| `POST /api/products/read` `{ url }` | `readProduct`: `{ ok: true, product }` or `{ ok: false, error: { code, detail } }` |
| `POST /api/videos` `MakeVideoRequest` | Validates with core's schema, queues the job, answers `202 { jobId }` at once |
| `GET /api/videos/<jobId>` | The job's progress, copy and video links (`JobView` in `src/lib/job-view.ts`) |
| `GET /api/videos/<jobId>/file[?download=1]` | The MP4, with byte ranges (phones need them to play and seek) |

- `src/server/video-maker.ts` builds one `createShikoVideoMaker` from the root `.env` (`FIRECRAWL_API_KEY`, `GEMINI_API_KEY`, optional `GEMINI_MODEL`). A missing key is the `SETUP` error.
- `src/server/video-jobs.ts` keeps live jobs in memory and runs them **one at a time** (renders are heavy). A finished job is also read back from `output/<jobId>.json`, so links keep working after a restart.
- The video is made inside the Next server process, so the machine needs FFmpeg and Chrome, like `pnpm make-video`.

## Run

```sh
pnpm dev          # from the repo root, then open http://localhost:3000
```

## Layout

```
src/app/                 the page, layout, icon and the route handlers (app/api/...)
src/components/          the steps: link-step, product-editor + photo-picker, style-picker, video-options,
                         make-progress, video-result, error-note, ui (shared pieces)
src/lib/                 browser-safe logic: messages (sq, en), API client, product draft, progress, hooks
src/server/              server-only: the video maker, the job queue, error responses
public/styles/           the style card previews (270x480, from `pnpm render:styles`)
next.config.ts           compiles the workspace packages and loads the root .env
```

## Notes for whoever changes this

- `next.config.ts` loads the root `.env` with `forceReload`: Next has already loaded (and cached) the env of `apps/web`, so a plain second call would skip the root file.
- Code that runs inside Next must not use `new URL(".", import.meta.url)` or `require.resolve("pkg/...")`: Turbopack bundles both, and the paths stop existing. The scenes and the renderer use `path.dirname(fileURLToPath(import.meta.url))` and a manual `node_modules` lookup instead.
- Product photos come from any shop, so they are plain `<img>` (next/image can't list every host).

## Plan

- Supabase for auth, the `video_jobs` table and video storage (`@supabase/ssr`, `@supabase/supabase-js`), replacing the in-memory queue and the local `output/` folder.
- Block private and loopback addresses before downloading pasted photo links (SSRF) before this runs on a public server.

## Depends on

- `@shikoai/core`, `@shikoai/pipeline`, `zod`
- `next`, `react`, `tailwindcss`, `@supabase/ssr`, `@supabase/supabase-js`
