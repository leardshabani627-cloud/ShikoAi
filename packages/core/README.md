# @shikoai/core

The shared domain language of ShikoAi. Every other package depends on this one, and this one depends on nothing in the repo.

## What lives here

| File | Exports |
| --- | --- |
| `src/platform.ts` | `Platform`, `PLATFORMS`, `PLATFORM_PRESETS`, `getPlatformPreset`, `PLATFORM_LABELS`, `VIDEO_DURATION_SECONDS` (10–15) |
| `src/safe-area.ts` | `Rect`, `safeRect`, `safeAreaEdgesCrossed`, `isInsideSafeArea` |
| `src/product.ts` | `Product`: `{ url, name, price, currency, images (best first, at least one), description }` |
| `src/product-reading.ts` | The `ProductReader` port, `ProductReadResult` and the typed errors `NOT_A_PRODUCT`, `NO_PRICE`, `BLOCKED`, `TIMEOUT`, `FAILED` |
| `src/currency.ts` | `CurrencyCodeSchema`: an upper-case ISO 4217 code this runtime can format |
| `src/style.ts` | `STYLE_IDS` (`clean`, `bold`, `luxury`), `StyleId`, `Style`: a visual look that maps to a scene template |
| `src/promo-copy.ts` | `PromoCopy`: `{ slogan (≤ 6 words), shortDescription (≤ 12 words), styleId, brandColor }`; `CopyLanguage` (`sq`, `en`), `PROMO_COPY_LIMITS`, `countWords` |
| `src/copy-writing.ts` | The `Copywriter` port, `CopyRequest` (`{ product, language }`) and `CopyResult` (`{ copy, source: "model" \| "fallback", attempts, problems, model? }`) |
| `src/brand-color.ts` | `BrandColorSchema`: `#RRGGBB` only |
| `src/video-job.ts` | `MakeVideoRequest` (`{ url, platform, lang, styleId?, product? }`; `product` is the user's edited product, which skips scraping); `VideoJob`, the record saved as `<jobId>.json` (request, product, copy, style and who chose it, image path, scene, video, error, events); `VideoJobStatus` (`queued`, `scraping`, `writing`, `rendering`, `done`, `failed`); `VideoJobEvent`; `RenderedVideoFile` |
| `src/video-making.ts` | The ports `makeVideo` uses besides the reader and the copywriter: `ProductImageDownloader`, `VideoRenderer`, `VideoJobStore` (`save`, `load`) |
| `src/scene-data.ts` | `SceneData` (`SceneDataSchema`, `SceneDataInput`): what a scene template shows, `{ name, price, currency, imageUrl, slogan, brandColor, logoUrl? }`; `sceneDataFrom(product, copy, imageUrl)` builds it, cutting a name over 160 characters at a word |
| `src/price-format.ts` | `formatPrice(amount, currency)`, `priceLocale`, `isSupportedCurrency` |

Each type is inferred from a Zod schema (`z.infer`), so the schema is the single source of truth. Use the schema to validate any data that crosses a boundary: a Firecrawl result, a Gemini response, a database row, a request body.

## Platform presets

Our own TypeScript (the idea comes from autoclip's platform strategy; no code copied). Every preset has `width`, `height`, `fps`, `maxDurationSec` (the platform's upload limit, not our 10–15 s), `safeArea` and `captionStyle`.

| id | Frame | Safe area (top / bottom / left / right, px) | Upload limit | Captions |
| --- | --- | --- | --- | --- |
| `tiktok` | 1080x1920 | 240 / 660 / 120 / 120, right 300 below y 840 (button rail) | 60 min | highlight, 64 px, 4 words |
| `reels` | 1080x1920 | 269 / 672 / 65 / 65 | 20 min | box, 56 px, 5 words |
| `shorts` | 1080x1920 | 288 / 672 / 48 / 192 | 3 min | highlight, 60 px, 4 words |
| `square` | 1080x1080 (Instagram feed) | 108 on every side (80% title-safe) | 60 min | clean, 46 px, 6 words |

- The safe areas are the zones `hyperframes check --safe-zone tiktok|reels|shorts|standard` tests against, scaled to the frame, so our layout tests and HyperFrames' check agree.
- Upload limits as reported in autoclip's notes (checked 2026-09); re-check before relying on them.
- `captionStyle` is for burned-in captions once videos get a voice-over; nothing uses it yet.
- `safeAreaEdgesCrossed(rect, preset)` names the edges a box crosses (empty when safe), including TikTok's wider right margin below y 840.

## SceneData rules

- `name` (≤ 160 chars) and `slogan` (≤ 120) are plain text; runs of whitespace collapse to one space. Templates escape them and fit long ones.
- `price` is a finite amount ≥ 0 in the currency's main unit; `currency` an upper-case ISO 4217 code this runtime can format.
- `brandColor` is `#RRGGBB` only, so it can't carry CSS.
- `imageUrl` and `logoUrl` are `http`, `https` or `file` URLs. `file:` is for samples; the asset step refuses it unless told otherwise.

## Prices

`formatPrice` formats in the locale shoppers in that currency expect: `19,99 €` (EUR), `$149.00` (USD), `£24.50` (GBP), `￥2,480` (JPY), `650 Lekë` (ALL), `59,99 zł` (PLN). Other supported currencies use English conventions. Spaces inside the result are no-break spaces.

## Rules

- No I/O, no SDKs, no environment variables. Only types, schemas, constants and pure functions.
- Ports live here (`ProductReader`, `Copywriter`, `ProductImageDownloader`, `VideoRenderer`, `VideoJobStore`). Adapters implement them, and `@shikoai/pipeline` depends only on the ports.

## Scripts

```sh
pnpm --filter @shikoai/core typecheck
pnpm test packages/core
```
