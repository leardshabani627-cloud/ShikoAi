# @shikoai/scenes

The HTML scene templates and the styles that fill them. A filled scene is a HyperFrames composition: 1080x1920 (9:16), 10–15 seconds long.

**Status:** scaffold only, nothing exported yet.

## Layout

```
templates/   one folder per style: index.html plus its CSS and assets
src/         the style catalog and the code that fills a template with a Product and PromoCopy
```

## Plan

- Export the catalog of `Style`s so the copywriter can choose from it.
- Fill a template with the product's title, price, images and the slogan, then write a ready-to-render HyperFrames project to a folder.
- Escape every value from the shop page before it goes into HTML.
- Keep templates free of network requests at render time. Download images first and reference them locally.

## Depends on

- `@shikoai/core`
