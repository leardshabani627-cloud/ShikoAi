// @shikoai/copywriter: writes the slogan and short description and picks a style, with the Gemini API.
export { checkCopyReply, type CopyCheck } from "./copy-check";
export type { CopyModel, CopyModelReply } from "./copy-model";
export { createCopywriter, type CopywriterOptions } from "./copywriter";
export { createGeminiCopyModel, DEFAULT_COPY_MODELS, type GeminiCopyModelOptions } from "./gemini-copy-model";
export { findInventedClaims, type CopyLines } from "./invented-claims";
export { safeDefaultCopy, SAFE_BRAND_COLOR } from "./safe-default-copy";
export { buildSloganRequest, type SloganRequest } from "./slogan-prompt";
