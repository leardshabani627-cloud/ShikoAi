# @shikoai/renderer

Turns a filled scene (a HyperFrames project folder from `@shikoai/scenes`) into an MP4 file.

**Status:** scaffold only, nothing exported yet.

## Plan

- Wrap the HyperFrames CLI (`npx hyperframes render`) in a small typed function. Pin the CLI version.
- Requires Node.js 22+, FFmpeg and Chrome on the machine that renders.
- Check the output after each render with `ffprobe`: the file is not empty, it is 1080x1920, and it lasts 10–15 seconds.
- Write renders to `/output` (git-ignored). Upload to Supabase Storage is the pipeline's job, not this package's.

## Depends on

- `@shikoai/core`
- HyperFrames CLI (`hyperframes` on npm), FFmpeg
