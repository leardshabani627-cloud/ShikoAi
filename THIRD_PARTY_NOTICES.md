# Third-party notices

Code, templates or assets copied or adapted from other projects are listed here, with the project name, source URL, license and what was used.

## HyperFrames themes

- **Project:** HyperFrames, https://github.com/heygen-com/hyperframes (commit `5906174`)
- **Files used:** `themes/neutral.css`, `themes/bold.css`, `themes/editorial.css`
- **License:** Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0. Copyright 2026 HeyGen, Inc. The project ships no NOTICE file.
- **Where:** `packages/scenes/styles/clean/theme.css` (from neutral), `packages/scenes/styles/bold/theme.css` (from bold), `packages/scenes/styles/luxury/theme.css` (from editorial).
- **What and how:** the 18-token theme contract (token names) and part of the values (colours, eases, beat length). Modified: each file's header says what changed (palette, fonts, px instead of cqmin units).

## Fonts (measurements only)

- **Fonts:** Inter, League Gothic, Archivo Black, Playfair Display, as the `@fontsource` builds embedded in the `hyperframes` CLI 0.9.86.
- **License:** SIL Open Font License 1.1.
- **Where:** `packages/scenes/src/font-widths.generated.ts` holds character advance widths measured from those fonts, to fit text before rendering. No font data is copied; HyperFrames draws the fonts at render time.
