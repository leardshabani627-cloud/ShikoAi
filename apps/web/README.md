# @shikoai/web

The ShikoAi web app: Next.js (App Router) with Tailwind CSS. Users paste a product link, preview the generated promo video, edit it and download it.

**Status:** scaffold only. One placeholder page that reads platform data from `@shikoai/core`.

## Run

```sh
pnpm dev          # from the repo root
```

Then open http://localhost:3000.

## Layout

```
src/app/          routes (App Router)
next.config.ts    lists the workspace packages Next must compile (they ship TypeScript source)
```

## Plan

- Supabase for auth, the `video_jobs` table and video storage (`@supabase/ssr`, `@supabase/supabase-js`).
- Server-only code (pipeline, API keys) stays in server components, route handlers and server actions. Only `NEXT_PUBLIC_*` values may reach the browser.

## Depends on

- `@shikoai/core`, `@shikoai/pipeline`
- `next`, `react`, `tailwindcss`, `@supabase/ssr`, `@supabase/supabase-js`
