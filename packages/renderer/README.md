# @shikoai/renderer

Turns a HyperFrames scene folder (a folder with an `index.html`, e.g. from `@shikoai/scenes`) into an MP4, then checks the file with ffprobe.

## API

```ts
import { render } from "@shikoai/renderer";

// a filled scene folder, e.g. one buildScene() from @shikoai/scenes wrote
const video = await render("output/platforms/aurora-glow-serum-clean-square-scene", "output/clean.mp4", {
  quality: "looks", // "draft" | "looks" (default) | "delivery"
  variables: { title: "…" }, // optional: values for composition variables the scene declares
  quiet: false, // true hides the CLI's progress output
  frame: { width: 1080, height: 1080 }, // the frame the MP4 must have; default 1080x1920
});
// video: { path, sizeBytes, width, height, durationSeconds, fps }
```

`render(scenePath, outPath, options?)`:

1. Fails early when `scenePath/index.html` does not exist.
2. Runs `hyperframes render <scene> --output <out> --quality <q> --strict`. Variables go through a temp `--variables-file` with `--strict-variables`, so a misspelled key fails the render.
3. Checks the output: the file exists and is not empty, and ffprobe reports the expected frame (default 1080x1920) and 10–15 s (`VIDEO_DURATION_SECONDS` from `@shikoai/core`). Otherwise it throws.

`checkScene(sceneDir, { safeZone })` runs `hyperframes check --json` on a scene folder (lint, runtime errors, text overflow and clipping, safe zone, motion, contrast) and returns `{ ok, findings }`. Without `safeZone`, a 9:16 scene is checked against TikTok, Reels and Shorts together; pass `"standard"` for the 80% title-safe box of a 1:1 scene.

Also exported: `probeVideo(path)`, `findPromoFormatProblems(video, frame)`, `assertPromoFormat(video, frame)`, `collectFindings(report)`, `renderSideBySide(paths, out)`, `locateHyperframesCli()`.

Scene templates have unfilled slots, so they are rendered through `renderVideo` in `@shikoai/pipeline` (`pnpm render:samples`), not directly.

## How it runs HyperFrames

- The `hyperframes` CLI is a dependency of this package, pinned to one exact version in the `catalog:` of `pnpm-workspace.yaml`. Renders don't change when a new CLI ships.
- It runs the CLI's entry script with the current Node binary: no `npx`, no shell, no network lookup of the CLI.
- The CLI collects anonymous usage data unless you sign in. Turn it off with `pnpm --filter @shikoai/renderer exec hyperframes telemetry disable`.

## Requirements

Node 22+, FFmpeg and ffprobe on `PATH`, and Chrome (the CLI finds or downloads one: `hyperframes browser ensure`).

## Depends on

- `@shikoai/core`
- `hyperframes` (CLI), `zod`
