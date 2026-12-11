// The texts of the front page (hero, how it works, what you get, questions), apart from messages.ts to keep
// each language file small. Only what ShikoAi really does today: no prices, plans, models or invented numbers.

export interface LandingStep {
  title: string;
  body: string;
}

/** One row of "What every video gets": a small label, the claim and a plain explanation. */
export interface LandingFeature {
  kicker: string;
  title: string;
  body: string;
}

export interface LandingText {
  hero: {
    label: string;
    title: readonly [string, string];
    sub: string;
    makeVideo: string;
    /** What every video gets, shown as chips beside the length: facts, not settings. */
    fixed: readonly [string, string];
    /** Short names of the three starting ideas (history, what if, science). */
    chips: readonly [string, string, string];
  };
  how: { title: string; steps: readonly [LandingStep, LandingStep, LandingStep] };
  features: {
    title: string;
    /** Under each picture: it comes from a real ShikoAi video. */
    proof: string;
    /** Under the sound picture: what is in the mix. */
    mix: string;
    /** Facts, voice, 3D scenes, sound. */
    rows: readonly [LandingFeature, LandingFeature, LandingFeature, LandingFeature];
  };
  faq: { title: string; items: readonly { q: string; a: string }[] };
}
