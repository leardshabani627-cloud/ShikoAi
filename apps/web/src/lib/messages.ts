// Every text on the page, in Shqip and English. The page picks one with useMessages().
import type { Platform, StyleId } from "@shikoai/core";
import type { ErrorCode } from "./job-view";
import { EN } from "./messages-en";
import { SQ } from "./messages-sq";

export type UiLanguage = "sq" | "en";

export interface FriendlyError {
  title: string;
  body: string;
}

export interface Messages {
  headline: string;
  tagline: string;
  switchLanguage: string;
  link: { title: string; placeholder: string; button: string; reading: string; hint: string };
  product: {
    title: string;
    hint: string;
    name: string;
    price: string;
    currency: string;
    photo: string;
    otherPhotos: string;
    photoLink: string;
    description: string;
    descriptionHint: string;
    nameRequired: string;
    priceInvalid: string;
    photoInvalid: string;
  };
  style: { title: string; ai: string; aiHint: string; names: Record<StyleId, string>; blurbs: Record<StyleId, string> };
  platform: { title: string; labels: Record<Platform, string>; shapes: Record<Platform, string> };
  language: { title: string };
  make: { button: string; remake: string; another: string };
  progress: {
    title: string;
    hint: string;
    steps: Record<"queued" | "writing" | "rendering" | "done", string>;
  };
  result: { title: string; download: string; fallbackNote: string; styleBy: (style: string, byAi: boolean) => string };
  errors: Record<ErrorCode, FriendlyError>;
  details: string;
}

export const MESSAGES: Record<UiLanguage, Messages> = { sq: SQ, en: EN };
