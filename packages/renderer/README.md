# @shikoai/renderer

Turns a HyperFrames scene folder (a folder with an `index.html`, e.g. from `@shikoai/scenes`) into an MP4, then checks the file with ffprobe.

## API

```ts
import { captureStills, render } from "@shikoai/renderer";

// a built composition folder, e.g. one createKitBuilder() from @shikoai/scenes wrote
const video = await render("output/<jobId>/scene", "output/<jobId>-silent.mp4", { quality: "looks", quiet: true });
// video: { path, sizeBytes, width: 1080, height: 1920, durationSeconds, fps }

// stills for the director's check, at the middle of each shot
const stills = await captureStills("output/<jobId>/scene", [1.2, 3.8, 6.5], "output/<jobId>/stills");
// { sheetPaths (contact sheets, 9 stills each, time-labelled), framePaths, stats, bad (indexes of blank or washed-out stills) }
```

`render(scenePath, outPath, options?)`:

1. Fails early when `scenePath/index.html` does not exist.
2. Runs `hyperframes render <scene> --output <out> --quality <q> --strict`. Variables go through a temp `--variables-file` with `--strict-variables`.
3. Checks the output: the file exists and is not empty, and ffprobe reports 1080×1920 and 10–30 s (`VIDEO_SECONDS` from `@shikoai/core`). Otherwise it throws.

`captureStills` runs `hyperframes snapshot --at …` and measures each still with FFmpeg `signalstats`: `isBadFrame` is true when the mean luma is under 12 or over 238, or its spread is under 8.

`checkScene(sceneDir, { safeZone })` runs `hyperframes check --json` and returns `{ ok, findings }`.

Also exported: `probeVideo(path)`, `findVideoFormatProblems`, `assertVideoFormat`, `PORTRAIT_FRAME`, `frameStats`, `parseSignalStats`, `collectFindings`, `locateHyperframesCli()`.

## How it runs HyperFrames

- The `hyperframes` CLI is a dependency of this package, pinned to one exact version in the `catalog:` of `pnpm-workspace.yaml`. Renders don't change when a new CLI ships.
- It runs the CLI's entry script with the current Node binary: no `npx`, no shell, no network lookup of the CLI.
- The CLI collects anonymous usage data unless you sign in. Turn it off with `pnpm --filter @shikoai/renderer exec hyperframes telemetry disable`.

## Requirements

Node 22+, FFmpeg and ffprobe on `PATH`, and Chrome (the CLI finds or downloads one: `hyperframes browser ensure`).

## Depends on

- `@shikoai/core`
- `hyperframes` (CLI), `zod`
