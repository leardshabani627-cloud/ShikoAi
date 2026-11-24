import type { SloganRequest } from "./slogan-prompt";

/** Port: one answer from a language model to one slogan request. Throws when the model can't be reached. */
export interface CopyModel {
  complete(request: SloganRequest): Promise<CopyModelReply>;
}

export interface CopyModelReply {
  /** The answer's text (JSON when all went well), or null when there was none. */
  text: string | null;
  /** How the answer ended: complete, refused by the model's safety rules, or cut off at the token limit. */
  ending: "complete" | "refused" | "cut-off";
  /** The provider's own reason, e.g. "SAFETY", for the problem message. */
  reason?: string;
  /** The model that answered, e.g. "gemini-3.6-flash". */
  model?: string;
}
