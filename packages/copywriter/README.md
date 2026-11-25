# @shikoai/copywriter

Writes the on-screen text for one product with the Gemini API (Google's official `@google/genai` SDK, free-tier Flash models) and picks the video style and accent colour. Input: a `Product` and a language (`"sq"` or `"en"`). Output: a `PromoCopy` from `@shikoai/core`, validated with Zod:

```ts
{ slogan: string;            // at most 6 words
  shortDescription: string;  // at most 12 words
  styleId: "clean" | "bold" | "luxury";
  brandColor: string }       // #RRGGBB
```

It never throws: an answer that can't be used is sent back once with what was wrong, and after that a safe default is returned.

## API

```ts
import { GoogleGenAI } from "@google/genai";
import { createCopywriter, createGeminiCopyModel } from "@shikoai/copywriter";
import { listStyles } from "@shikoai/scenes"; // in the pipeline's composition root, not here

const copywriter = createCopywriter({
  model: createGeminiCopyModel(new GoogleGenAI({ apiKey })), // the caller reads GEMINI_API_KEY
  styles: listStyles().map((style) => style.meta),            // ids + the descriptions the model reads
});

const result = await copywriter.write({ product, language: "sq" });
result.copy;      // PromoCopy
result.source;    // "model" | "fallback"
result.attempts;  // 1, or 2 after a rejected first answer
result.problems;  // why answers were rejected, oldest first
```

`createCopywriter` implements the `Copywriter` port from core. `CopyModel` is this package's own port for "one answer to one request", so the retry and checks are tested with a fake model, and another provider needs only a new adapter.

## How copy is written

1. **Prompt.** [`src/slogan-prompt.ts`](src/slogan-prompt.ts) holds everything the model reads: the task, the limits, the truth rules and one guide per language. The product's name, price and description go in the user turn as data, with the styles and their descriptions.
2. **Gemini.** One `generateContent` request ([`src/gemini-copy-model.ts`](src/gemini-copy-model.ts)) with the prompt as `systemInstruction` and structured JSON output (`responseJsonSchema`, from [`src/copy-reply-schema.ts`](src/copy-reply-schema.ts)). The free models are asked in order, `gemini-3.8-flash` → `gemini-3.6-flash` → `gemini-3.5-flash-lite`: the SDK retries a 408, 429 or 5xx once, and when a model is still overloaded (503), out of free quota (429) or gone (404), the next one is asked. `CopyResult.model` says which one answered. A safety block or a cut-off answer counts as unusable.
3. **Checks.** The answer must be JSON, match `PromoCopySchema` (word and character limits, style id, `#RRGGBB`), use a style that was offered, and pass [`findInventedClaims`](src/invented-claims.ts).
4. **Retry once.** If any check fails, the model is asked again with the list of problems. If the second answer fails too, the safe default is used.
5. **Busy models.** When no model can be reached at all (on the free tier all three are sometimes busy at the same moment), the copywriter waits 6 s (`busyRetryDelayMs`) and asks once more. If that fails too (or the key is wrong, or every free quota is used up), the safe default is used. Every failed try is listed in `problems`.

## Truth rules

The prompt tells the model never to mention a price, currency, discount, sale, percentage, free shipping or limited-time offer, and never to invent materials, features, rankings, awards, guarantees or health effects. `findInventedClaims` checks the parts a machine can check:

| Found in the copy | Rejected when |
| --- | --- |
| A currency sign or name (`€`, `$`, `USD`, `lekë`, …) | always |
| `%`, "per cent", "përqind" | always |
| Offer words (`sale`, `free shipping`, `zbritje`, `ofertë`, `falas`, `vetëm sot`, …) | the product data doesn't use the same words |
| Rankings and guarantees (`the best`, `#1`, `bestseller`, `më i miri`, `i garantuar`, …) | the product data doesn't use the same words |
| Any number | the same number isn't in the product's name or description |

## Albanian

For `"sq"` the prompt asks for standard Albanian as a native copywriter in Albania and Kosovo writes it: `ë` and `ç` always in place, natural phrasing instead of word-for-word translation, the informal "ti", common Albanian words over loanwords, sentence case. Brand and product names stay as they are.

## Safe default

`safeDefaultCopy` claims nothing: slogan "Zbuloje tani" / "Discover it now", the product's own name as the description (shortened to 12 words), the `clean` style and the dark slate `#1F2937`.

## Free tier

- Get a key at <https://aistudio.google.com/apikey> and put it in the root `.env` as `GEMINI_API_KEY`.
- `gemini-3.8-flash`, `gemini-3.6-flash` and `gemini-3.5-flash-lite` are free of charge on the free tier (Google's pricing page, 2026-11-24). Google shows each project's free limits in AI Studio, not in its docs. Free requests are served last when demand is high: on 2026-11-24 `gemini-3.8-flash` answered 503 several times in a row, while the other two answered.
- `GEMINI_MODEL` in `.env` replaces the list, comma-separated in the order to try, e.g. `GEMINI_MODEL=gemini-3.6-flash,gemini-3.5-flash-lite`. Flash-Lite writes weaker Albanian (it slipped into the formal "ju"), so keep it last.
- On the free tier Google may use prompts and answers to improve its products. We only send public shop data (name, price, description) and our own prompt. Switch to a paid key before sending anything private.

## Try it

```sh
pnpm copy <product-url> --lang sq   # or --lang en; --fresh skips the 24 h scrape cache
```

The command lives in `packages/pipeline/scripts/copy-cli.ts`, because it joins the scraper and the copywriter. It reads `FIRECRAWL_API_KEY` and `GEMINI_API_KEY` from the root `.env`, and `GEMINI_MODEL` if set. Every run that isn't cached spends Firecrawl credits, and every run makes one or two Gemini requests.

## Depends on

- `@shikoai/core`
- `@google/genai`, `zod`
