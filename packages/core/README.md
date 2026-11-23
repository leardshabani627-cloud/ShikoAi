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

Each type is inferred from a Zod schema (`z.infer`), so the schema is the single source of truth. Use the schema to validate any data that crosses a boundary: a Firecrawl result, a Claude response, a database row, a request body.

## Rules

- No I/O, no SDKs, no environment variables. Only types, schemas and constants.
- Ports (interfaces such as `ProductReader`) will be added here once the first adapter is built. Adapters implement them, and `@shikoai/pipeline` depends only on the ports.

## Scripts

```sh
pnpm --filter @shikoai/core typecheck
pnpm test packages/core
```
