// Every text on the page, in Shqip and English. The page picks one with useMessages().
import type { ErrorCode, VisibleStep } from "./job-view";
import type { LandingText } from "./landing-messages";
import { EN } from "./messages-en";
import { SQ } from "./messages-sq";

export type UiLanguage = "sq" | "en";

export interface FriendlyError {
  title: string;
  body: string;
}

/** A starting idea on the welcome screen: its card title and the prompt it fills in. */
export interface IdeaCard {
  title: string;
  prompt: string;
}

/** A page of plain text: About, Privacy. */
export interface InfoPage {
  title: string;
  intro: string;
  sections: readonly { heading: string; body: string }[];
}

export interface Messages {
  welcome: string;
  ask: string;
  newVideo: string;
  switchLanguage: string;
  prompt: {
    title: string;
    placeholder: string;
    length: string;
    seconds: (n: number) => string;
    lengthNote: (n: number) => string;
    button: string;
    tooShort: string;
    /** The mic button, before and while listening, and the line when the microphone is refused. */
    speak: string;
    stopSpeaking: string;
    micBlocked: string;
    ideas: string;
    cards: readonly [IdeaCard, IdeaCard, IdeaCard];
  };
  progress: {
    title: string;
    hint: string;
    queued: (place: number) => string;
    left: (seconds: number) => string;
    steps: Record<VisibleStep, string>;
    building: (place: string) => string;
    stills: string;
    /** The scene viewer: "Scene 2 / 6", a tile's label, the arrows. */
    scene: (n: number, total: number) => string;
    openScene: (n: number) => string;
    previousScene: string;
    nextScene: string;
  };
  myVideos: {
    title: string;
    empty: string;
    making: string;
    failed: string;
    open: (title: string) => string;
    remove: (title: string) => string;
  };
  footer: { about: string; privacy: string; code: string; home: string };
  landing: LandingText;
  about: InfoPage;
  privacy: InfoPage;
  result: {
    title: string;
    download: string;
    copyCaption: string;
    copied: string;
    /** When the browser won't copy: the caption is shown to copy by hand. */
    copyFailed: string;
    another: string;
    again: string;
    note: string;
  };
  showcase: {
    title: string;
    hint: string;
    see: string;
    prompt: string;
    useIt: string;
    close: string;
    play: (title: string) => string;
  };
  errors: Record<ErrorCode, FriendlyError>;
  details: string;
}

export const MESSAGES: Record<UiLanguage, Messages> = { sq: SQ, en: EN };
