# @shikoai/scenes

The video styles and the code that fills them. A filled scene is a HyperFrames project: 1080x1920 (9:16), 30 fps, 10–15 s, every image local.

## API

```ts
import { buildScene, getStyle, listStyles } from "@shikoai/scenes";

listStyles();          // [clean, bold, luxury]: each a SceneStyle
getStyle("luxury");    // throws for an unknown id, naming the known ones

// data: a SceneData, already validated with SceneDataSchema from @shikoai/core
await buildScene("bold", data, "out/scene");  // out/scene/index.html is ready for @shikoai/renderer
```

Every style exports the same `SceneStyle`, so the pipeline switches styles by id only:

```ts
interface SceneStyle {
  meta: Style;               // id, name, description: what the copywriter reads to pick a style
  directory: string;         // the style's HyperFrames project folder
  durationSeconds: number;   // 10–15
  textBoxes: SceneTextBoxes; // name, price, slogan, endName, endPrice: where text sits and in which font
}
```

`renderVideo(styleId, data, outPath)` in `@shikoai/pipeline` validates, builds and renders in one call.

## Styles

| id | Look | Motion | Length | Theme base |
| --- | --- | --- | --- | --- |
| `clean` | White, one product card, Inter, the shop's colour on the price badge and button | Soft slow zoom, calm fades | 12 s | HyperFrames `neutral` |
| `bold` | Near-black, the shop's colour, violet and cyan blocks; League Gothic capitals, Archivo Black price | Six hard cuts, punch-ins, a big 560 px price badge that pops and wobbles | 10 s | HyperFrames `bold` |
| `luxury` | Warm near-black, ivory serif (Playfair Display), gold hairlines and price tag | One slow camera push over the whole film, long crossfades | 14 s | HyperFrames `editorial` |

All scene code is ours. The theme tokens start from HyperFrames themes (Apache-2.0, listed in `THIRD_PARTY_NOTICES.md`); lemo-opuscar was only looked at, nothing taken.

### Layout of a style folder

```
styles/<id>/
  index.html        markup with {{slots}} and the GSAP timeline
  theme.css         the 18 HyperFrames theme tokens
  layout.css        positions and the text safety rules (end-card.css too, where a style splits it)
  style.ts          exports the SceneStyle (meta, length, text boxes)
  assets/           filled per video: product.<ext>, logo.<ext>
  hyperframes.json, meta.json
```

### Rules every style follows

- **Same slots.** `{{name}}`, `{{priceText}}`, `{{slogan}}`, `{{endName}}`, `{{productImage}}`, `{{brandColor}}`, `{{accentInk}}`, the fitted sizes and line counts, and `{{{logoMarkup}}}`. A style may use the brand colour quietly (luxury keeps gold and shows the shop's colour as one short line), but every slot must appear: the filler fails on a slot without a value or a value without a slot.
- **Safe area.** Text stays inside the zone TikTok, Reels and Shorts all keep clear: y 288–1248, x 120–888, and x ≤ 780 below y 840. In practice every style sets text in x 180–780.
- **Text boxes match the CSS.** `style.ts` describes each box (width, font, sizes, line height, letter-spacing, capitals); `layout.css` uses the sizes the filler picks, with `overflow-wrap: anywhere`, a max height and 0.1 em padding so tall glyphs aren't clipped.
- **All 18 theme tokens** in `theme.css`, so registry items installed with `hyperframes add` take the style's palette.
- **CSS is inlined when a scene is built.** HyperFrames only embeds fonts named in inline `<style>` blocks; a font named only in a linked sheet silently falls back to a system font. Styles keep their CSS in files; `buildScene` inlines every `<link rel="stylesheet">` from the style folder, and a test checks each style's fonts end up inline.

## How a template is filled

- **Escaping.** `{{x}}` takes plain text and is always HTML-escaped (`&`, `<`, `>`, `"`, `'`), in text and attributes. `{{{logoMarkup}}}` takes only markup built by our own code (`trustedHtml`).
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
```

Videos go to `output/styles/` and `output/samples/`; the filled scenes stay next to them (`…-scene/`). To look at one:

```sh
pnpm --filter @shikoai/renderer exec hyperframes preview ../../output/styles/aurora-glow-serum-bold-scene
```

## Depends on

- `@shikoai/core`
