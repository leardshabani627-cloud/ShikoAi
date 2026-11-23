# Reference notes

What ShikoAi takes from the projects cloned here, and what it must not take. Written 2026-11-23.
All four are shallow clones, read-only: nothing in `packages/` or `apps/` may import from `reference/`.
Anything copied or adapted goes into `THIRD_PARTY_NOTICES.md` in the same change.

| Folder | Source | Commit | License |
| --- | --- | --- | --- |
| `hyperframes/` | github.com/heygen-com/hyperframes | `5906174` | Apache-2.0 (repo). `player` and `shader-transitions` READMEs say MIT; treat as Apache-2.0 until their package.json says otherwise |
| `autoclip/` | github.com/zhouxiaoka/autoclip | `dd1f5da` | MIT, (c) 2024 AutoClip Team |
| `lemo-opuscar/` | github.com/lemomo-ai/lemo-opuscar | `8ca0dd8` | Code MIT; every `*.md` and image prompt CC BY-NC 4.0; demo stills CC BY 4.0 |
| `cinematic-skill/` | github.com/Moh4696/cinematic-skill | `bf43556` (v1.0.1) | MIT, (c) 2026 exploraX |

Use levels: **use directly** = we depend on the published package or install the item as is;
**rewrite the idea** = we write our own TypeScript/HTML from the concept, no code copied;
**inspiration only** = we look, we copy nothing.

## Never use (any project)

- Items named after or showing another brand: in hyperframes `registry/`: `yt-*` (10 items), `spotify-card`,
  `slack-notification-ad`, `heygen-avatar-promo-card`, `apple-money-count`, `chatgpt-exchange`, `claude-exchange`,
  `instagram-follow`, `tiktok-follow`, `x-post`, `x-follow-card`, `reddit-post`, `macos-*`, `ios26-liquid-glass`,
  and the `nyt-graph` example. `logo-outro` ships the Figma logo and "figma.com" by default (see below).
- Any "Made with …" line or logo from these projects (autoclip's outro and templates carry "Made with AutoClip").
- Any text from lemo-opuscar's Markdown files or prompts, in code, in docs or in Claude prompts.

## 1. hyperframes (Apache-2.0)

Everything runs through the published npm packages, pinned to one exact version (0.9.86 when this was written).
The repo itself is only for reading.

| Part | Use | How we use it |
| --- | --- | --- |
| `hyperframes` CLI (npm) | Use directly | `packages/renderer` runs the CLI's bin with Node (no `npx`, no shell): `render <sceneDir> -o <out.mp4> --variables-file <job.json> --strict`. `check --json` and `snapshot` are our QA gate for new templates. |
| `@hyperframes/player` | Use directly | `apps/web` preview step. `<hyperframes-player src=… controls>` plays a composition live; `type="video/mp4"` plays the finished render with the same API (`play`, `seek`, `currentTime`, events). Set `sandbox-origin="opaque"` because our compositions carry shop-scraped text. Size the element with `aspect-ratio: 9 / 16` and `width`/`height` = 1080/1920. It auto-injects its runtime from a CDN when missing: check this works behind our CSP. |
| `@hyperframes/shader-transitions` | Use directly | Scene-to-scene transitions inside a template. `init({ bgColor, scenes: [ids], transitions: [{ time, shader: "cinematic-zoom", duration }], timeline: tl })`. 14 shaders (`SHADER_NAMES`). Ship its `dist/index.global.js` inside the template folder (global `HyperShader`), never a CDN link. With shaders, a fill on the composition root is dropped: paint the background on a full-bleed child. Falls back to a plain cut without WebGL. |
| `themes/*.css` | Rewrite the idea | Themes are **not** in the npm package (`files: bin, dist`). The contract (`themes/CONTRACT.md`): 18 tokens, `--bg --fg --muted --surface --border --brand --accent --accent-2`, `--font-display --font-body --font-mono`, `--radius --space-1..3`, `--dur-beat --ease-standard --ease-emphasis`. Registry items read these with fallbacks (`var(--fg, #…)`), so if every ShikoAi style defines all 18 tokens, any registry item we install takes our palette for free. `neutral` ≈ our "clean", `bold` ≈ a loud sale style, `editorial` ≈ a premium style. We write our own values. |
| `registry/components/badge-pop` | Rewrite the idea | It is a notification bell with a ≤4-character count, not a price tag. Take the motion: scale 0→1 with `back.out(2.4)` over 0.42 s, then one 1.18× pulse (0.12 s, yoyo). Our price badge is our own markup. |
| `registry/blocks/cinematic-zoom` | Ignore the block | A 1920×1080 demo with hand-written WebGL, its own blueprint scene and a Google Fonts import. The same effect is the `cinematic-zoom` shader in `@hyperframes/shader-transitions`: use that for a transition. A slow push-in on the product photo is just a GSAP `scale` tween, not this block. |
| `registry/blocks/product-turntable` | Inspiration only (for now) | Needs a GLB/glTF model; shops give photos. Loads three.js from a CDN; 1920×1080. Keep the pattern: every frame is `render(t)` from one linear GSAP clock (seek-safe). Revisit if a product ever comes with a 3D model. |
| `registry/blocks/camera-dolly-zoom` | Inspiration only | Needs real depth (layers at 2+ z-depths); a flat photo gains nothing. Possible later as a premium move: product cut out with `hyperframes remove-background` on z = 0 over a layered backdrop. Focal length solved from `d · tan(FOV/2) = const`. |
| `registry/blocks/logo-outro` | Rewrite the idea | Default content is the Figma logo and "figma.com": never install it as is. The idea for our end card: the shop's own logo assembling, a soft glow, tagline fade, URL pill. |
| `registry/components/caption-*` (17) | Use directly, v2 | For voice-over captions later. Fit for shop ads: `caption-highlight`, `caption-pill-karaoke`, `caption-kinetic-slam`, `caption-clip-wipe`, `caption-weight-shift`, `caption-gradient-fill`. Their word list is hard-coded (`{ text, start, end }`): we generate it from voice timing. 15 of 17 import Google Fonts at render time: switch to bundled fonts or local `@font-face` files. |

Things to watch for every registry item we install:
- The four blocks above are 1920×1080: recompose for 1080×1920, don't squeeze.
- Most load GSAP, three.js or fonts from a CDN. Renders must not fetch: vendor the files into the template.
- Installed items are Apache-2.0 source in our repo: keep their header, mark our changes, add a notice line.

**Ignore in hyperframes:** `packages/` except `player` and `shader-transitions` (we use the CLI, not `engine`/`producer`/`studio` internals),
`skills/`, `docs/`, `examples/`, `plans/`, `releases/`, all brand-named registry items above, `registry/examples/` (not studied).

## 2. autoclip (MIT)

A Python app that cuts long videos into clips. Nothing is copied; three ideas shape our TypeScript platform presets.

**`backend/services/platform_strategy.py` → rewrite the idea.** One frozen record per platform, looked up by id or alias.
What our `PlatformPreset` (in `packages/core`) needs, derived from it:

| Field | TikTok | Instagram Reels | YouTube Shorts |
| --- | --- | --- | --- |
| frame | 1080×1920 | 1080×1920 | 1080×1920 |
| fps | 30 | 30 | 30 |
| photo layout (product photo ≠ 9:16) | `crop` / `fit` / `blur` (blurred copy behind) | same | same |
| hard max length | none (60 min) | none (20 min) | 180 s |
| recommended length | ≤ 90 s | ≤ 180 s | ≤ 60 s |
| safe zone for text | HyperFrames `--safe-zone tiktok` | `reels` | `shorts` |
| cover / thumbnail | portrait | portrait | portrait |
| aliases | `tiktok` | `instagram`, `reels` | `shorts`, `youtube_shorts` |

Also: `subtitle_style`, `title_style`, `title_motion` per platform; a validator that rejects a landscape output for vertical-only targets.
Limits were "checked 2026-09" by autoclip: re-check before we rely on them. Our 10–15 s promos sit far inside all of them,
so the fields that matter most are frame, fps, safe zone and photo layout.

**`backend/services/output_branding.py` → rewrite the idea** (for an optional "Made with ShikoAi" card on a free plan):
- A finished render must never be lost to branding: if the outro fails, ship the video without it.
- Prove the outro's real duration with `ffprobe` before using it; report body + outro length so the caller can check 10–15 s.
- Write to a temp file, then rename (atomic). Cache conformed assets by a hash of (version, size, fps).
- Log the error class and a fixed reason only, never paths or command lines.
- Better for us: draw the outro inside the HyperFrames composition, so there is no concat and no time-base mismatch.

**`backend/assets/templates/` (cinema, editorial, news, street) → rewrite the idea.** Each template is a manifest plus an overlay page.
Our style manifest should carry: `id`, `version`, `name` (per language), `fit` (scores per product category, which helps Claude pick a style),
`canvas` (aspects, px, fps), `motion` (zoom mode `creep` or `step`, intro zoom from/duration), `slots` (pixel boxes for title, price, slogan),
`safeArea`, `limits` (e.g. max slogan words), `fields` (required/optional data), `audio`, `cover`.
Their overlay JS draws every frame as a pure function of `t` and escapes text before it touches HTML: same rule for us.
Line capacity before rendering: `floor((1080 − 2 × inset) / fontSize)` characters per line, so copy is checked before a render, not after.

**Ignore in autoclip:** the templates' HTML/CSS/JS themselves (talking-head subtitle overlays, CJK fonts, "Made with AutoClip"), face framing fields,
Bilibili/Douyin/Xiaohongshu publishing, `frontend/`, `src-tauri/`, transcription (SenseVoice), every other service.

## 3. lemo-opuscar (code MIT, docs CC BY-NC 4.0)

**Inspiration only.** ShikoAi is a commercial product: the docs' extra permission covers making one's own films, not putting the text into a product or service.
So no `STYLE.md`/`DEMO.md`/guide text and no image prompts, anywhere, including Claude prompts. The demo stills are CC BY 4.0 but we don't ship them either.

Looked at: the list of 100 style folders and the styleframes of `glass-product`, `pop-art` and `text-flash-cuts` (all 16:9).
Directions for ShikoAi styles, described in our own words:
- **Dark studio**: black stage, one hard light, glossy reflections around the product. For cosmetics, tech, jewellery.
- **Pop grid**: flat saturated primaries, the product repeated in a grid, a huge price number on a tilted card with a hard offset shadow. For cheap, fun or food products.
- **Colour-block type**: two or three flat blocks (cream, red, black), oversized vertical type, one short line. For fashion.
- Folders worth a look later: `swiss-motion`, `risograph`, `silkscreen-poster`, `bauhaus-shapes`, `memphis-diorama`, `tilt-shift`, `teardown`, `art-deco`, `neon-tubes`, `halftone-dossier`.

**Ignore in lemo-opuscar:** every `*.md`, `prompts/`, `core/`, `plugin/`, music and voice tracks (six narrations have their own service terms), Clawd and third-party marks.
`text-flash-cuts` is marked ✦: its demo needs an image generator we don't have.

## 4. cinematic-skill (MIT)

Python + Skia, drawn frame by frame. We rewrite two ideas in TypeScript; nothing is copied.
The repo is at v1.0.1 and has no "v2"; read "v2 voice timing" as ShikoAi's own later voice-over feature.

**`scripts/make_beats.py` → rewrite the idea** as a beat table plus lint for the copywriter's output:
- One row per line: start, length, the one thing on screen ("hero"), the typed text.
- Before any voice exists, estimate: ~14.5 letters per second, 0.45 s pause between lines, 0.9 s lead-in.
- Lints worth keeping: too many words per line (they use 22 for long films; a 12 s ad needs far fewer);
  digits in the spoken text (voices misread them: send "twenty-nine ninety" to TTS, show "€29.90" on screen);
  the same phrase both typed on screen and spoken word for word.

**`scripts/captions.py` → rewrite the idea** for voice-over captions:
- Word start times from each word's share of the line's letters; digits count longer.
- Chunk words into caption groups with a max per style (5–9), break early at punctuation once half full;
  a group ends when the next starts, the last one 0.25 s after the line.
- Style ideas: current word swiped in a highlight colour; plain text over a bottom gradient; caps on a coloured bar.
- When real audio exists, use word times from `npx hyperframes transcribe` instead of the letter estimate.
- Related (read for the data shape only): `build_narration.py` writes `timing.json`
  `{ total_duration, lead_in, tail_out, tempo, segments: [{ id, caption, vo, start, end, duration }] }`,
  fits speech to a target length with a tempo between 0.90 and 1.15, and refuses outside that range: rewrite the copy instead of distorting the voice.
  Narration is loudness-normalised to −16 LUFS, −1.5 dBTP, 48 kHz.

**Ignore in cinematic-skill:** `engine.py`, `render.py`, `burn_captions.py` (Skia drawing), `fetch_commons.py`, `make_map.py`, sound and font scripts,
`assets/`, `references/`, plugin manifests, `PROMPT.md`.
