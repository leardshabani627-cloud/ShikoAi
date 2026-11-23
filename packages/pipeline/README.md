# @shikoai/pipeline

Connects every step into one flow: product URL → `Product` → `PromoCopy` → filled scene → MP4. It moves a `VideoJob` through its statuses: `queued`, `reading-product`, `writing-copy`, `rendering`, then `ready` or `failed`.

**Status:** scaffold only, nothing exported yet.

## Plan

- Depend on ports (interfaces) from `@shikoai/core`, not on concrete adapters, so each step can be swapped or faked in tests.
- Provide one composition root that wires the real adapters (`scraper`, `copywriter`, `scenes`, `renderer`) together.
- Record a clear `error` on the job when a step fails, and stop there.

## Depends on

- `@shikoai/core`
- `@shikoai/scraper`, `@shikoai/copywriter`, `@shikoai/scenes`, `@shikoai/renderer` (composition root only)
