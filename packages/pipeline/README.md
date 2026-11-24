# @shikoai/pipeline

Connects every step into one flow: product URL → `Product` → `PromoCopy` → filled scene → MP4. It will move a `VideoJob` through its statuses: `queued`, `reading-product`, `writing-copy`, `rendering`, then `ready` or `failed`.

**Status:** the render step works (`renderVideo`). Reading the product and writing the copy are not wired yet.

## renderVideo

```ts
import { renderVideo } from "@shikoai/pipeline";

const video = await renderVideo("clean", {
  name: "Aurora Glow Serum",
  price: 19.99,
  currency: "EUR",
  imageUrl: "https://shop.example.com/serum.jpg",
  slogan: "Glow that lasts all day.",
  brandColor: "#E4572E",
  logoUrl: "https://shop.example.com/logo.svg", // optional
}, "output/aurora.mp4");
// { path, sizeBytes, width: 1080, height: 1920, durationSeconds: 12, fps: 30, styleId }
```

1. Validates the data with `SceneDataSchema` (from core). Bad data throws with a readable list of problems.
2. Builds the filled scene with `buildScene` (from scenes) in a temp folder for the platform: the style's 9:16 or 1:1 layout, escaped text fitted inside the safe area, formatted price, local images.
3. Renders it with `render` (from renderer), which checks the MP4 has the platform's frame and lasts 10–15 s.
4. Deletes the temp folder. Pass `sceneDir` to keep the scene somewhere instead.

Options: `platform` (`tiktok` default, `reels`, `shorts`: 1080x1920; `square`: 1080x1080 for the Instagram feed), `quality` (`draft` | `looks` | `delivery`), `quiet`, `sceneDir`, `allowLocalFiles` (accept `file:` image URLs; samples and tests only, never user input).

The platform picks the style's layout for its frame, the safe area every text box must stay in (building fails otherwise) and the frame the MP4 is checked against.

## Samples

```sh
pnpm render:samples        # every product in packages/scenes/samples
pnpm render:sample         # only aurora-glow-serum
pnpm render:styles         # one sample in every style + output/styles/<sample>-compare.mp4
pnpm render:platforms      # one sample in every style as 9:16 and 1:1 → output/platforms/
```

`scripts/render-samples.ts` and `scripts/render-styles.ts` share `scripts/sample-verification.ts`. Each render keeps its filled scene next to the MP4, then checks it: `hyperframes check` must pass with no text overflow, clipping or safe-zone finding, and ffprobe must report the platform's frame, the style's length and 30 fps. 9:16 scenes are checked against the TikTok, Reels and Shorts zones at once, 1:1 scenes against the title-safe box. It exits non-zero if any sample fails.

## Copy

```sh
pnpm copy <product-url> --lang sq   # --lang en for English; --fresh skips the 24 h scrape cache
```

`scripts/copy-cli.ts` reads the product page with the scraper, then asks the copywriter (Gemini) for `{ slogan, shortDescription, styleId, brandColor }`, offering the styles from `@shikoai/scenes`. It prints the result as JSON plus a summary, including any answer that was rejected and why. Exit code 2 means the page couldn't be read, 3 that the safe default copy was used. Needs `FIRECRAWL_API_KEY` and `GEMINI_API_KEY` in the root `.env` (`GEMINI_MODEL` optional).

## Plan

- Depend on ports (interfaces) from `@shikoai/core`, not on concrete adapters, so each step can be swapped or faked in tests.
- One composition root wires the real adapters (`scraper`, `copywriter`, `scenes`, `renderer`). `renderVideo` is the first piece of it.
- Record a clear `error` on the job when a step fails, and stop there.

## Depends on

- `@shikoai/core`, `@shikoai/scenes`, `@shikoai/renderer`; the scripts also use `@shikoai/scraper`, `@shikoai/copywriter` and `@google/genai`
- `zod`
