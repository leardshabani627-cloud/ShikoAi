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
2. Builds the filled scene with `buildScene` (from scenes) in a temp folder: escaped text, fitted sizes, formatted price, local images.
3. Renders it with `render` (from renderer), which checks the MP4 is 1080x1920 and 10–15 s.
4. Deletes the temp folder. Pass `sceneDir` to keep the scene somewhere instead.

Options: `quality` (`draft` | `looks` | `delivery`), `quiet`, `sceneDir`, `allowLocalFiles` (accept `file:` image URLs; samples and tests only, never user input).

## Samples

```sh
pnpm render:samples        # every product in packages/scenes/samples
pnpm render:sample         # only aurora-glow-serum
pnpm render:styles         # one sample in every style + output/styles/<sample>-compare.mp4
```

`scripts/render-samples.ts` and `scripts/render-styles.ts` share `scripts/sample-verification.ts`. Each render keeps its filled scene next to the MP4, then checks it: `hyperframes check` must pass with no text overflow, clipping or safe-zone finding, and ffprobe must report 1080x1920, the style's length and 30 fps. It exits non-zero if any sample fails.

## Plan

- Depend on ports (interfaces) from `@shikoai/core`, not on concrete adapters, so each step can be swapped or faked in tests.
- One composition root wires the real adapters (`scraper`, `copywriter`, `scenes`, `renderer`). `renderVideo` is the first piece of it.
- Record a clear `error` on the job when a step fails, and stop there.

## Depends on

- `@shikoai/core`, `@shikoai/scenes`, `@shikoai/renderer` (and later `@shikoai/scraper`, `@shikoai/copywriter`)
- `zod`
