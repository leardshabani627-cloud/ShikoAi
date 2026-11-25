# @shikoai/scenes

The video styles and the code that fills them. A filled scene is a HyperFrames project for one platform: 1080x1920 (9:16: TikTok, Reels, Shorts) or 1080x1080 (1:1: Instagram feed), 30 fps, 10–15 s, every image local.

## API

```ts
import { buildScene, downloadImage, getStyle, listStyles } from "@shikoai/scenes";

listStyles();          // [clean, bold, luxury]: each a SceneStyle
getStyle("luxury");    // throws for an unknown id, naming the known ones

// data: a SceneData, already validated with SceneDataSchema from @shikoai/core
await buildScene("bold", "square", data, "out/scene");  // out/scene/index.html is ready for @shikoai/renderer

// Saves an http(s) image as output/<job>-product.<ext> (image types only, ≤ 15 MB) and returns its absolute path.
await downloadImage("https://shop.example.com/runner.jpg", "output", "<job>-product");
```

`downloadImage` is the pipeline's `ProductImageDownloader`; `buildScene` uses the same checks when it brings an image into a scene.

`buildScene(styleId, platform, data, sceneDir)` picks the style's layout for the platform's frame, refuses to build if any text box would reach into the platform's unsafe area, and writes the filled scene. Every style exports the same `SceneStyle`, so the pipeline switches styles by id only:

```ts
interface SceneStyle {
  meta: Style;               // id, name, description: what the copywriter reads to pick a style
  directory: string;         // the style's HyperFrames project folder
  durationSeconds: number;   // 10–15
  ctaText: string;           // the end-card button
  layouts: { portrait: StyleLayout; square: StyleLayout };
}
interface StyleLayout {
  stylesheet: "portrait.css" | "square.css";  // places everything that is not text
  textBoxes: SceneTextBoxes;                   // name, price, slogan, endName, endPrice, cta
}
```

A `TextBox` is a rectangle on the canvas (`x`, `y`, `widthPx`, `heightPx`) plus its type (font, sizes, line height, letter-spacing, capitals, padding, alignment). `renderVideo(styleId, data, outPath, { platform })` in `@shikoai/pipeline` validates, builds and renders in one call.

## Styles

| id | Look | Motion | Length | Theme base |
| --- | --- | --- | --- | --- |
| `clean` | White, one product card, Inter, the shop's colour on the price badge and button | Soft slow zoom, calm fades | 12 s | HyperFrames `neutral` |
| `bold` | Near-black, the shop's colour, violet and cyan blocks; League Gothic capitals, Archivo Black price | Six hard cuts, punch-ins, a big price disc that pops and wobbles | 10 s | HyperFrames `bold` |
| `luxury` | Warm near-black, ivory serif (Playfair Display), gold hairlines and price tag | One slow camera push over the whole film, long crossfades | 14 s | HyperFrames `editorial` |

In 1:1, clean and bold stack photo and text in the 864 px title-safe square; luxury turns into two columns (framed photo left, text right).

All scene code is ours. The theme tokens start from HyperFrames themes (Apache-2.0, listed in `THIRD_PARTY_NOTICES.md`); lemo-opuscar was only looked at, nothing taken.

### Layout of a style folder

```
styles/<id>/
  index.html        markup with {{slots}} and the GSAP timeline
  theme.css         the 18 HyperFrames theme tokens
  layout.css        shared look (text.css too, where a style splits it out)
  portrait.css      9:16 positions of everything that is not text
  square.css        1:1 positions of everything that is not text
  style.ts          exports the SceneStyle: meta, length, button text, a text-box layout per frame shape
  assets/           filled per video: product.<ext>, logo.<ext>
  hyperframes.json, meta.json
```

### Rules every style follows

- **Same slots.** `{{name}}`, `{{priceText}}`, `{{slogan}}`, `{{endName}}`, `{{ctaText}}`, `{{productImage}}`, `{{frameWidth}}`, `{{frameHeight}}`, `{{{sceneVars}}}` and `{{{logoMarkup}}}`. The filler fails on a slot without a value or a value without a slot.
- **One source for where text goes.** `style.ts` holds every text box; the filler turns them into CSS variables (`--name-x`, `--name-y`, `--name-w`, `--name-h`, `--name-size`, `--name-align`, …) in `{{{sceneVars}}}`, and the CSS places text only through them. The boxes the tests check are the boxes drawn.
- **Text never enters the unsafe area.** `safe-layout.test.ts` checks every text box of every style against every platform's safe area (`safeAreaEdgesCrossed` from core), and that every sample's fitted text stays inside its box (no line wider, no block taller). `buildScene` checks the boxes again at build time.
- **All 18 theme tokens** in `theme.css`, so registry items installed with `hyperframes add` take the style's palette.
- **CSS is inlined when a scene is built.** HyperFrames only embeds fonts named in inline `<style>` blocks; a font named only in a linked sheet silently falls back to a system font. `buildScene` inlines every `<link rel="stylesheet">` (with `format.css` standing for `portrait.css` or `square.css`), and a test checks each style's fonts end up inline.

## How a template is filled

- **Escaping.** `{{x}}` takes plain text and is always HTML-escaped (`&`, `<`, `>`, `"`, `'`), in text and attributes. `{{{sceneVars}}}` and `{{{logoMarkup}}}` take only CSS or markup built by our own code from numbers, validated colours and escaped paths (`trustedHtml`).
- **Price.** `formatPrice` from core: `19,99 €`, `$149.00`, `￥2,480`, `650 Lekë`, with no-break spaces. A price may shrink but is never shortened: if it can't fit, building fails.
- **Long text.** `fitText` picks the largest size in the box's list at which the text wraps into the lines the box allows, else shortens at a word and adds "…". Widths come from the real advance widths of each font (`font-widths.generated.ts`, measured from the fonts HyperFrames embeds), plus letter-spacing and capitals, estimated 2% wide.
- **Brand colour.** The text on it is white or near-black, whichever contrasts more (always ≥ 3:1).
- **Images.** http(s) images are downloaded (image types only, at most 15 MB); `file:` only with `allowLocalFiles`. Blocking private and loopback addresses (SSRF) before user URLs reach this is still a TODO in `scene-assets.ts`.

## Samples

`samples/sample-products.ts`: three products chosen to break templates (short and very long names, EUR/USD/ALL, dark and light brand colours, with and without a logo). Images are drawn stand-ins, not real products.

```sh
pnpm render:styles                  # aurora-glow-serum in all 3 styles + a side-by-side compare video
pnpm render:styles nordlys-headphones
pnpm render:samples                 # each sample in its own style (clean)
pnpm render:platforms               # aurora-glow-serum in every style as 9:16 and 1:1, each checked
```

Videos go to `output/styles/` and `output/samples/`; the filled scenes stay next to them (`…-scene/`). To look at one:

```sh
pnpm --filter @shikoai/renderer exec hyperframes preview ../../output/styles/aurora-glow-serum-bold-scene
```

## Depends on

- `@shikoai/core`
