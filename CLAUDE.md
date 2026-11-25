# ShikoAi

ShikoAi is a web app that turns an online shop's product link into a 10–15 second promo video: vertical (9:16) for TikTok, Instagram Reels and YouTube Shorts, or square (1:1) for the Instagram feed.

## Pipeline

```
product URL
  → Firecrawl reads the product page          (packages/scraper)
  → Gemini API writes a slogan, picks a style  (packages/copywriter)
  → an HTML scene template is filled           (packages/scenes)
  → HyperFrames renders the MP4                (packages/renderer)
  → the user previews, edits, downloads        (apps/web)
```

`packages/pipeline` runs these steps in order (`makeVideo`) and moves a `VideoJob` through `scraping`, `writing`, `rendering`, then `done` or `failed`. The product image is downloaded before rendering; `output/<jobId>.mp4` and `output/<jobId>.json` (every input) are saved.

## Stack

Node 22+, TypeScript (strict), pnpm workspaces, Next.js App Router + Tailwind CSS, Supabase (auth, database, storage), HyperFrames (render), Firecrawl JS SDK, Google Gen AI SDK (Gemini), Zod (validation), Vitest (tests), ESLint.

## Repo layout

| Path | Purpose |
| --- | --- |
| `apps/web` | Next.js app: the one-page flow (link → editable product → style, platform, language → progress → player and download), route handlers under `src/app/api` |
| `packages/core` | Shared types and Zod schemas: `Product`, `VideoJob`, `Style`, `Platform`, `PromoCopy`, `SceneData`; the `ProductReader` port and its typed errors; platform presets and safe areas; `formatPrice` |
| `packages/scraper` | Reads product data (Firecrawl) |
| `packages/copywriter` | AI slogan and style choice (Gemini API) |
| `packages/scenes` | The video styles (`styles/clean`, `bold`, `luxury`), the style registry and the template filler |
| `packages/renderer` | HyperFrames render wrapper |
| `packages/pipeline` | Connects everything: url → mp4 (`makeVideo`, the composition root, the `make-video` and `copy` commands) |
| `reference/` | Read-only clones of other projects. Git-ignored, except `NOTES.md` (what we use from each, and how) |
| `output/` | Local renders. Git-ignored |

## Dependency rule

```
core  ←  scraper, copywriter, scenes, renderer  ←  pipeline  ←  web
```

- `core` depends on nothing in the repo and does no I/O.
- Adapters (`scraper`, `copywriter`, `scenes`, `renderer`) depend only on `core`. They never import each other.
- `pipeline` works against ports (interfaces) defined in `core`. Only its composition root imports the adapters.
- `web` calls `pipeline` from server code only. It never imports an adapter directly.

## Commands

Run from the repo root.

| Command | Does |
| --- | --- |
| `pnpm install` | Install all workspaces |
| `pnpm dev` | Start the web app on http://localhost:3000 (it makes videos in its own process: needs the keys in `.env`, FFmpeg and Chrome) |
| `pnpm build` | Build every package that has a build script (today: the web app) |
| `pnpm test` | Run all Vitest tests once |
| `pnpm lint` | ESLint over the whole repo, including the size rules below |
| `pnpm typecheck` | `tsc --noEmit` in every workspace |
| `pnpm scrape <url>` | Read one product page with Firecrawl and print the Product or the typed error (cached 24 h in `.cache/scraper`) |
| `pnpm scrape:check` | Read the five real product pages in `packages/scraper/scripts/real-product-pages.ts`; passes at 4 of 5 |
| `pnpm make-video <url> --platform tiktok --lang sq` | One command from a product link to `output/<jobId>.mp4` + `output/<jobId>.json`, printing each step (`--style bold` to choose the style, `--fresh` to skip the scrape cache) |
| `pnpm copy <url> --lang sq` | Read a product page, then let Gemini write the slogan, short description, style and brand colour (`--lang en` for English) |
| `pnpm render:samples` | Render the 3 sample products to `output/samples/`, then check each (HyperFrames layout check + ffprobe) |
| `pnpm render:sample` | The same for the first sample only |
| `pnpm render:styles` | Render one sample in every style (clean, bold, luxury) plus a side-by-side compare video in `output/styles/` |
| `pnpm render:platforms` | Render one sample in every style as 9:16 and 1:1 to `output/platforms/`, each checked for cut text and the safe area |

Before calling work done, run `pnpm typecheck`, `pnpm lint` and `pnpm test`, and make sure all three pass.

## Rules

1. **Clean architecture.** Domain types and rules live in `core`. I/O (HTTP, SDKs, files, database) lives in adapters. Dependencies point inward, as in the dependency rule above. Pass clients and keys in, don't reach for globals.
2. **Files under 200 lines.** Enforced by ESLint `max-lines`. Split by responsibility when a file grows.
3. **Functions under 50 lines.** Enforced by ESLint `max-lines-per-function` (test files are exempt).
4. **Domain names.** Name files and functions after what they mean in ShikoAi: `product-reader.ts`, `slogan-prompt.ts`, `scene-filler.ts`. Never `utils.ts`, `helpers.ts`, `common.ts`, `misc.ts` or similar.
5. **Early returns.** Handle the error and edge cases first and return. No `else` after `return`, no deep nesting.
6. **Every package has its own README.** Update it when the package's public API or plan changes.
7. **Never commit secrets.** Keys live in `.env` at the repo root (git-ignored). `.env.example` lists the names with empty values. Only `NEXT_PUBLIC_*` values may reach the browser; `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` and `FIRECRAWL_API_KEY` stay on the server.
8. **Validate at boundaries.** Parse every Firecrawl result, Gemini response, request body and database row with a Zod schema from `core`.
9. **Strict TypeScript.** No `any`, no `@ts-ignore`. Prefer types inferred from Zod schemas.
10. **`reference/` is read-only.** Read it to learn, never import from it and never edit it. If code, templates or assets are copied or adapted from it, add an entry to `THIRD_PARTY_NOTICES.md` (project, source URL, license, what was used) in the same change.

## Conventions

- Workspace packages export TypeScript source (`"exports": { ".": "./src/index.ts" }`). Next compiles them through `transpilePackages` in `apps/web/next.config.ts`; add every new package there.
- Shared dependency versions live in the `catalog:` section of `pnpm-workspace.yaml`.
- TypeScript is pinned to 6.0.x because typescript-eslint does not support TypeScript 7 yet.
- `apps/web/next.config.ts` loads the root `.env`, so there is one env file for the whole repo.
- Video format constants live in `core`: `PLATFORM_PRESETS` (frame, fps, safe area, captions per platform) and `VIDEO_DURATION_SECONDS` (10–15). Don't hard-code them elsewhere.
- Text positions live in each style's `style.ts`, one layout per frame shape; CSS reads them from generated variables. Never position text in CSS by hand.
- Gemini API through the official `@google/genai` SDK, free-tier models tried in order: `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite` (the next one when a model is busy or out of quota). `GEMINI_MODEL` in `.env` replaces the list (comma-separated).
- Rendering needs FFmpeg and Chrome on the machine. Run the HyperFrames CLI as `npx hyperframes`.
- Package code also runs inside Next (Turbopack). Never use `new URL(".", import.meta.url)` or a literal `require.resolve("pkg/...")` there; use `path.dirname(fileURLToPath(import.meta.url))` and plain file lookups.
