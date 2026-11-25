# @shikoai/pipeline

Connects every step into one flow: product URL → `Product` → `PromoCopy` → local image → filled scene → MP4. It moves a `VideoJob` through `queued`, `scraping`, `writing`, `rendering`, then `done` or `failed`.

## makeVideo

```ts
import { createShikoVideoMaker } from "@shikoai/pipeline";

const maker = createShikoVideoMaker({ firecrawlApiKey, geminiApiKey, outputDir: "output", scrapeCacheDir: ".cache/scraper" });
const result = await maker.makeVideo(
  { url: "https://shop.example.com/products/runner", platform: "tiktok", lang: "sq" }, // styleId? to choose the style yourself
  { onEvent: (event) => console.log(event.type) }, // scraping, writing, rendering, then done or failed
);
result.ok;      // true: result.videoPath is output/<jobId>.mp4
result.jobPath; // output/<jobId>.json, saved either way
```

1. **scraping**: the `ProductReader` reads the page. A typed error (`NOT_A_PRODUCT`, `NO_PRICE`, `BLOCKED`, `TIMEOUT`, `FAILED`) ends the job as failed.
2. **writing**: the `Copywriter` writes slogan, description, style and colour (it never fails; at worst it gives safe default copy).
3. **rendering**: the style is the user's `styleId` if given, otherwise the AI's. The product image is downloaded to `output/<jobId>-product.<ext>` first (the scraper's best image, then the next, up to 3), so the render never fetches anything. Then the `VideoRenderer` renders and checks `output/<jobId>.mp4`.
4. **done** or **failed**: the `VideoJob` record is saved as `output/<jobId>.json`, with the request, the product as read, the copy (and which model wrote it), the style and who chose it, the image path, the exact scene data, the video's frame, length and size, any error with its step, and every event with its time.

`makeVideo` never throws for a failed step; it throws only for an invalid request or job id, or if the JSON can't be saved.

For the web page the maker also has:

- `readProduct(url)`: reads the page on its own, so the user can check and edit the product first.
- `makeVideo({ ..., product })`: with the edited product in the request, the page is not read again and the job starts at **writing**.
- `makeVideo(request, { jobId })`: a UUID chosen by the caller, so a page can follow the job before it ends.
- `findJob(jobId)`: the saved record of a finished job (the `VideoJobStore`'s `load`).

### Clean architecture

- [`src/make-video.ts`](src/make-video.ts) only orchestrates. It imports nothing but core, and every step is a port from core: `ProductReader`, `Copywriter`, `ProductImageDownloader`, `VideoRenderer`, `VideoJobStore`. Its tests use fakes for all five.
- [`src/shiko-video-maker.ts`](src/shiko-video-maker.ts) is the composition root: the only file that wires the real adapters (Firecrawl reader with its cache, Gemini copywriter, `downloadImage` from scenes, `renderVideo`, the JSON file store). `render-video.ts` (scenes + renderer) and `file-job-store.ts` belong to it.

### CLI

```sh
pnpm make-video <product-url> --platform tiktok --lang sq   # platform: tiktok | reels | shorts | square; lang: sq | en
pnpm make-video <product-url> --style bold                  # choose the style instead of the AI
pnpm make-video <product-url> --fresh                       # read the page again instead of the 24 h cache
```

It prints each event as it happens, then the slogan, style, video and job file. Exit code 1 means bad arguments or a missing key, 2 a failed job. It needs `FIRECRAWL_API_KEY` and `GEMINI_API_KEY` in the root `.env`.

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

- Store jobs in Supabase instead of JSON files: a new `VideoJobStore` adapter, no change to `makeVideo`.
- Block private and loopback addresses before downloading images from shop pages (SSRF; TODO in `scene-assets.ts`), before this runs on a server.

## Depends on

- `@shikoai/core`, `@shikoai/scenes`, `@shikoai/renderer`; the scripts also use `@shikoai/scraper`, `@shikoai/copywriter` and `@google/genai`
- `zod`
