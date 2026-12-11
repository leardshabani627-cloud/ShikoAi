# Cinematic front page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace ShikoAi's welcome screen with a cinematic one-page front page: a video hero with the prompt bar, how it works, what you get, the showcase, questions, footer.

**Architecture:** All in `apps/web` (client components, no new routes, no pipeline change). The landing texts live in their own message files so `messages-en.ts` / `messages-sq.ts` stay under 200 lines. Pictures in the feature rows are real ShikoAi output copied into `public/features/`.

**Tech Stack:** Next.js App Router, React 19, Tailwind v4 tokens from `globals.css`, next/image, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-11-front-page-design.md`

## Global Constraints

- ShikoAi's own look only: deep `#060a16`, night `#0a1022`, panel `#10182d`, raise `#162038`, ink `#eef1f8`, muted `#8b95b3`, line `#1f2b46`, accent `#8b7cf6`, gradient `linear-gradient(135deg,#5b8def,#8b7cf6)`; red only for problems. No lime, no Higgsfield wording or images.
- No feature that doesn't exist (no model picker, aspect choice, uploads, prices, plans, credits, sign-up); no invented numbers, ratings or testimonials; no other brands' logos.
- Every new text in Shqip and English. Headline EN "FROM ONE IDEA / TO A FINISHED VIDEO", SQ "NGA NJË IDE / TE NJË VIDEO E GATSHME".
- Files under 200 lines, functions under 50 (ESLint), domain names, early returns, strict TS.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` pass at the end.

## Review Focus

1. A 360 px phone with the Albanian headline: no sideways scroll, the headline wraps without cutting words.
2. Reduced motion: no background video plays; posters show instead.
3. Slow network: the hero is readable (navy + posters) before any video loads; typing is never blocked.
4. Switching SQ/EN while on the front page changes every new text at once.
5. Keyboard: Tab reaches the idea chips, Length chip, send button and "Make a video"; Enter in the box still sends.

Each is checked in Task 5 with headless Chrome (390 px and 1440 px, both languages, `prefers-reduced-motion: reduce` emulated) and the overflow measure `document.documentElement.scrollWidth - innerWidth === 0`.

---

### Task 1: Landing texts

**Files:**
- Create: `apps/web/src/lib/landing-messages.ts` (type `LandingText`), `apps/web/src/lib/landing-en.ts`, `apps/web/src/lib/landing-sq.ts`, `apps/web/src/lib/landing-messages.test.ts`
- Modify: `apps/web/src/lib/messages.ts` (add `landing: LandingText`; drop `welcome` and `ask` once Task 2 removes their users), `messages-en.ts`, `messages-sq.ts` (`landing: LANDING_EN` / `LANDING_SQ`)

**Interfaces:**
- Produces: `LandingText { hero: { label; title: readonly [string, string]; sub; makeVideo; fixed: readonly [string, string] }; how: { title; steps: readonly [Step, Step, Step] }; features: { title; rows: readonly [Row, Row, Row, Row] }; faq: { title; items: readonly { q: string; a: string }[] } }` with `Step = { title; body }`, `Row = { kicker; title; body }`. Read through `useMessages().landing`.

- [ ] **Step 1: Test** `landing-messages.test.ts`: "has the same shape in Shqip and English": `LANDING_SQ.faq.items.length === LANDING_EN.faq.items.length` and every string in both (walk the object) is non-empty and has no `TODO`.
- [ ] **Step 2: Run** `pnpm --filter @shikoai/web exec vitest run src/lib/landing-messages.test.ts` → FAIL (module missing).
- [ ] **Step 3: Write** the type and both texts. FAQ (true today only): free on a shared free daily limit; no account; up to 30 s, a few minutes to make; site in Shqip and English, videos in English; Your videos lives in this browser.
- [ ] **Step 4: Run** the test → PASS; `npx tsc --noEmit` in `apps/web` → clean.

### Task 2: Hero with the prompt bar

**Files:**
- Create: `apps/web/src/components/front-hero.tsx` (`FrontHero`), `hero-reel.tsx` (`HeroReel`: the montages), `prompt-bar.tsx` (`PromptBar`: glass panel = box + Length chip + two fixed chips + send), `idea-chips.tsx` (`IdeaChips`)
- Modify: `prompt-step.tsx` (renders `FrontHero`, then Tasks 3's sections, then `Showcase`), `globals.css` (hero keyframes if any)
- Delete: `welcome.tsx`, `idea-cards.tsx`, `public/cards/` stays only if still used (it isn't → delete), `star-glow` CSS

**Interfaces:**
- Consumes: `LandingText.hero`, `PromptBox` (reused inside `PromptBar` with a `bare` look), `LengthPicker`, `SHOWCASE`, `showcaseFile`.
- Produces: `PromptBar({ ref, prompt, seconds, invalid, busy, onPrompt, onSeconds, onSubmit })`; the textarea keeps `id="prompt"` (the header button and the showcase use it).

- [ ] **Step 1:** `HeroReel`: the three `*-preview.mp4` side by side (`grid-cols-3` from `sm`, one on phones), `muted loop playsInline autoPlay preload="none"` with `poster`, started by an IntersectionObserver and paused off screen; under `prefers-reduced-motion: reduce` render only the posters. Over it a navy gradient (`from-night/40 via-night/70 to-night`).
- [ ] **Step 2:** `FrontHero`: full column width (negative side margins to cancel the column padding), `min-h-[88dvh]`, content centred: label pill, the two-line uppercase headline (`font-black`, `tracking-tight`, `text-[clamp(2.4rem,8vw,5.5rem)]`, `text-balance`, `hyphens-none`), the sub line, `PromptBar`, `IdeaChips`, the error / too-short note.
- [ ] **Step 3:** check in the browser at 390 and 1440 px (no overflow, readable) and `npx tsc --noEmit` → clean.

### Task 3: How it works, what you get, questions

**Files:**
- Create: `how-it-works.tsx` (`HowItWorks`), `feature-rows.tsx` (`FeatureRows`), `feature-pictures.tsx` (one picture per row), `front-faq.tsx` (`FrontFaq`, `<details>` list), `apps/web/src/lib/feature-media.ts` (the real caption text of video 66b4e58f and its 48 loudness peaks)
- Create assets: `public/features/scene-1.jpg … scene-4.jpg` (stills from `output/66b4e58f…/stills-2` and `output/12b46a45…/stills-2`, 540 px wide JPEG)

**Interfaces:**
- Consumes: `LandingText.how/features/faq`, `showcaseFile`.
- Produces: `FEATURE_CAPTION: string` (copied verbatim from `output/66b4e58f-da10-41e5-8cac-0e1114bb8b6b-caption.txt`), `FEATURE_PEAKS: readonly number[]` (48 values 0–1 from `kosovo-2008.mp4`'s audio via ffmpeg `astats`/downsample).

- [ ] **Step 1:** Rows: facts → the real caption as a post card; voice + captions → the `kosovo-1389` montage in a phone frame; 3D scenes → the four stills in a tilted grid; music → `FEATURE_PEAKS` as bars with "−14 LUFS". Alternate sides from `lg`, stacked on phones.
- [ ] **Step 2:** `HowItWorks`: three numbered cards. `FrontFaq`: native `<details>`, one open at a time not required.
- [ ] **Step 3:** browser check at 390/1440 px; `npx tsc --noEmit` → clean.

### Task 4: Header over the hero

**Files:**
- Modify: `app-header.tsx` (sticky, transparent at the top, `bg-night/80 backdrop-blur` + bottom line once scrolled; optional `onMake` shows the gradient "Make a video" button), `app-shell.tsx` (passes `onMake` only while no video is open: scroll to top and focus `#prompt`)
- Create: `apps/web/src/lib/use-scrolled.ts` (`useScrolled(threshold = 24): boolean`, via `useSyncExternalStore` on `scroll`)

- [ ] **Step 1:** implement; browser check: transparent over the hero, solid after scrolling, button focuses the box.

### Task 5: Verify and document

- [ ] **Step 1:** headless Chrome shots: 1440 and 390 px, SQ and EN, top and each section, reduced motion; overflow = 0; console without errors; send a prompt still opens the waiting screen (use a very short prompt that is refused, so no video job runs).
- [ ] **Step 2:** `pnpm typecheck`, `pnpm lint`, `pnpm test` → all exit 0.
- [ ] **Step 3:** update `apps/web/README.md` (the flow's step 1 and the components list).
