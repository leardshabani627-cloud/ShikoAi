/** The prompt asks for something ShikoAi doesn't make (sexual content, hate, gore, attacks on a real person). */
export class RefusedError extends Error {
  constructor(readonly reason: string) {
    super(reason);
    this.name = "RefusedError";
  }
}

export const QUOTA_MESSAGE = "Free daily limit reached, try again tomorrow";

/** Every free Gemini model is out of quota. */
export class QuotaError extends Error {
  constructor() {
    super(QUOTA_MESSAGE);
    this.name = "QuotaError";
  }
}

/** The AI's answer didn't match the schema, even after one repair request. */
export class InvalidReplyError extends Error {
  constructor(readonly details: string) {
    super(`The AI's answer could not be used: ${details}`);
    this.name = "InvalidReplyError";
  }
}

/** The voice is longer than the video may be, even at the fastest speed. */
export class VoiceTooLongError extends Error {
  constructor(readonly seconds: number, readonly maxSeconds: number) {
    super(`The voice is ${seconds.toFixed(1)} s, longer than ${maxSeconds} s`);
    this.name = "VoiceTooLongError";
  }
}
