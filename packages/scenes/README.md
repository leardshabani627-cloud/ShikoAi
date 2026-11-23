# @shikoai/scenes

The HTML scene templates and the styles that fill them. A scene is a HyperFrames composition: 1080x1920 (9:16), 30 fps, 10–15 seconds long.

**Status:** one template, `clean`, with hard-coded sample data. No TypeScript exports yet.

## Layout

```
templates/<style>/   one HyperFrames project per style
  index.html         the composition: variables, markup, GSAP timeline
  theme.css          the style's tokens (HyperFrames' 18-token theme contract)
  assets/            images and fonts, always local
  hyperframes.json   HyperFrames project config (where `hyperframes add` installs items)
  meta.json          project id and name for HyperFrames Studio
src/                 later: the style catalog and the code that fills a template
```

## Template: clean

Warm paper ground, one white product card, dark ink, one accent colour. 12 s at 30 fps.

| Time | What happens |
| --- | --- |
| 0–3 s | The product photo is on screen from frame 0 (the thumbnail), rises 60 px and settles out of a slow 1.24× zoom, then keeps a slow push-in to 1.05× |
| 2–5 s | The product name slides up |
| 5–8 s | The price pops in an accent badge: elastic scale-in, then one pulse |
| 7.6 s | Name and price fade out |
| 8–10 s | The slogan fades in |
| 10–12 s | End card: round product photo, name, price, "Shop now" pill |

**Safe area.** Text stays inside x 180–780 and y 960–1248 (the end card: y 680–1080). That keeps the top 10% and bottom 20% free as asked, and also clears the stricter zone HyperFrames checks for TikTok, Reels and Shorts together (y 288–1248, and nothing right of x 780 below y 840, where TikTok's buttons sit).

**Variables** (declared on `<html>`, set per render with `render(…, { variables })`):

| id | type | sample value |
| --- | --- | --- |
| `productName` | string, max 40 | Aurora Glow Serum |
| `price` | string, max 14 | €29.90 |
| `slogan` | string, max 60 | Glow that lasts all day. |
| `productImage` | string (path inside the scene folder) | `assets/sample-product.svg` |
| `cta` | string, max 20 | Shop now |
| `accent` | colour | `#E4572E` |

The sample photo (`assets/sample-product.svg`) is a drawn stand-in made for this repo, not a real product.

All content sits in the root composition (no sub-compositions) on purpose: HyperFrames' `--variables` only reaches the root, and that is how the pipeline will fill a template.

## Working on a template

Use the pinned CLI from `@shikoai/renderer`:

```sh
pnpm --filter @shikoai/renderer exec hyperframes check ../scenes/templates/clean       # lint, layout, safe zone, contrast
pnpm --filter @shikoai/renderer exec hyperframes snapshot ../scenes/templates/clean --at 0,3,6,9,11
pnpm --filter @shikoai/renderer exec hyperframes preview ../scenes/templates/clean     # live preview in the browser
pnpm render:sample                                                                      # full MP4 + ffprobe check
```

`check` should report no errors. Expected warnings for `clean`: one composition with five clips (deliberate, see above), and the end card lines are on screen just under the 2 s HyperFrames suggests for a closing line (the 12 s brief gives the end card 2 s).

## Rules for templates

- Escape every value from the shop page before it goes into HTML (the pipeline does this when it fills a template).
- No network at render time: images and fonts live in `assets/`. GSAP still loads from the CDN line HyperFrames scaffolds; vendor it before production.
- Each style defines all 18 theme tokens in its `theme.css`, so registry items installed with `hyperframes add` take its palette.
- Ideas borrowed from other projects are listed in `reference/NOTES.md`; copied code also goes in `THIRD_PARTY_NOTICES.md`.

## Depends on

- `@shikoai/core`
