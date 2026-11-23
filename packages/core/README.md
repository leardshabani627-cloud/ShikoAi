# @shikoai/core

The shared domain language of ShikoAi. Every other package depends on this one, and this one depends on nothing in the repo.

## What lives here

| File | Exports |
| --- | --- |
| `src/platform.ts` | `Platform`, `PLATFORMS`, `PLATFORM_LABELS`, `VIDEO_FRAME` (1080x1920), `VIDEO_DURATION_SECONDS` (10–15) |
| `src/product.ts` | `Product`, `Price` and their Zod schemas |
| `src/style.ts` | `Style`, a visual look that maps to a scene template |
| `src/promo-copy.ts` | `PromoCopy`, the slogan plus the chosen style id |
| `src/video-job.ts` | `VideoJob`, `VideoJobStatus` |
| `src/scene-data.ts` | `SceneData` (`SceneDataSchema`, `SceneDataInput`): what a scene template shows, `{ name, price, currency, imageUrl, slogan, brandColor, logoUrl? }` |
| `src/price-format.ts` | `formatPrice(amount, currency)`, `priceLocale`, `isSupportedCurrency` |

Each type is inferred from a Zod schema (`z.infer`), so the schema is the single source of truth. Use the schema to validate any data that crosses a boundary: a Firecrawl result, a Claude response, a database row, a request body.

## SceneData rules

- `name` (≤ 160 chars) and `slogan` (≤ 120) are plain text; runs of whitespace collapse to one space. Templates escape them and fit long ones.
- `price` is a finite amount ≥ 0 in the currency's main unit; `currency` an upper-case ISO 4217 code this runtime can format.
- `brandColor` is `#RRGGBB` only, so it can't carry CSS.
- `imageUrl` and `logoUrl` are `http`, `https` or `file` URLs. `file:` is for samples; the asset step refuses it unless told otherwise.

## Prices

`formatPrice` formats in the locale shoppers in that currency expect: `19,99 €` (EUR), `$149.00` (USD), `£24.50` (GBP), `￥2,480` (JPY), `650 Lekë` (ALL), `59,99 zł` (PLN). Other supported currencies use English conventions. Spaces inside the result are no-break spaces.

## Rules

- No I/O, no SDKs, no environment variables. Only types, schemas, constants and pure functions.
- Ports (interfaces such as `ProductReader`) will be added here once the first adapter is built. Adapters implement them, and `@shikoai/pipeline` depends only on the ports.

## Scripts

```sh
pnpm --filter @shikoai/core typecheck
pnpm test packages/core
```
