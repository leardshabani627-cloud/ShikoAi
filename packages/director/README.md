# @shikoai/director

Gemini as the brain of a video. It implements the `Director` port from core.

```ts
import { GoogleGenAI } from "@google/genai";
import { createGeminiDirector } from "@shikoai/director";

const director = createGeminiDirector(new GoogleGenAI({ apiKey }), { models, log });
await director.classify(prompt);                       // "factual" | "fiction", or RefusedError
await director.write(request, research);               // Script, claims checked against the facts
await director.shorten(script, maxWords);              // when the voice runs too long
await director.design(script, research, manifest);     // ScenePlan: 1–4 places built from the kit's parts
await director.redesign(place, reason, script, manifest); // one place again, same id, after a bad still
await director.direct(script, voice, manifest);        // ShotList from the kit's menu + this video's places
await director.review(sheetPaths, shots, manifest, times); // StillReview: ok / camera / set / rebuild per shot
```

| File | Does |
| --- | --- |
| `gemini-model.ts` | `createGeminiModel`: structured JSON replies (`responseJsonSchema`), images for the review, a thinking level per call (minimal, low, high). Tries `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite` in order on 404, 429, 500, 503, 504 or a timeout; every model at 429 → `QuotaError`; all busy → one more round after 4 s. A blocked prompt → `RefusedError`. |
| `model-reply.ts` | `askFor(model, request, zodSchema, lastResort?)`: parses the reply; one repair request quoting the problems; a second bad reply is tried against `lastResort` if given, then `InvalidReplyError`. A non-empty `refused` field → `RefusedError`. |
| `script-prompt.ts` | The script rules: a hook in line 1, display vs spoken text (no digits spoken), facts only from the research, unsure claims told as legend, fiction labelled, 8–15 hashtags, a mood; the word budget for the length. Refuses sexual content, hate, gore and attacks on real living people. |
| `claim-check.ts` | `checkClaims`: a claim whose numbers or names are not in the facts becomes a legend; fiction gets no sources. |
| `design-prompt.ts` | The set designer's rules (subject big and central with an id, repeats for cities and forests, honest approximations of real places, no logos or faces) and the menu: real models first (with their real sizes; people with an action, seated at seat height, small things on table tops), then parts and shapes. `redesign` keeps the place's id. |
| `design-reply.ts` | The design reply: numbers just out of range (a 2 cm table top, speed 8) are brought into range and ids made slugs, then checked with `scenePlanSchemaFor`. Models keep their own colours; only models keep an `action`. If the repaired reply still names parts or models the kit lacks, those items are left out and the rest is built, so a design falls back to the ready sets only when nothing is usable. |
| `shot-prompt.ts` | The shot rules and the kit menu; built places come first, with their moves and targets (`options.target`, an item id or `center`). Replies are checked against the manifest (`shotListSchemaFor`). |
| `review-prompt.ts` | Contact sheets with time labels; one verdict per shot; `rebuild` when a built place itself is wrong. |

Keys come in from the caller (`GEMINI_API_KEY` in the root `.env`); this package reads no environment variables. `GEMINI_MODEL` (comma-separated) replaces the model list in the web app and CLI.
