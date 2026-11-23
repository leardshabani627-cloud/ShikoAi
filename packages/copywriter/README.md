# @shikoai/copywriter

Takes a `Product` and the list of available `Style`s and returns a `PromoCopy`: a short on-screen slogan and the id of the style that fits the product best.

**Status:** scaffold only, nothing exported yet.

## Plan

- Call the Claude API through the official Anthropic SDK (`@anthropic-ai/sdk`).
- Default model: `claude-opus-5-5`.
- Ask for structured output and validate it with `PromoCopySchema`. Reject a `styleId` that is not in the list it was given.
- Check `stop_reason` before reading the content (handle `refusal`).
- The caller creates the Anthropic client (from `ANTHROPIC_API_KEY`) and passes it in. The package never reads environment variables itself.

## Depends on

- `@shikoai/core`
- `@anthropic-ai/sdk`
- `zod`
