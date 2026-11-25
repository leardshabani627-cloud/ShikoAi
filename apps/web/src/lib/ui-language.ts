"use client";
// The page's language (Shqip by default), kept in localStorage so it survives a reload.
import { useSyncExternalStore } from "react";
import { MESSAGES, type Messages, type UiLanguage } from "./messages";

const STORAGE_KEY = "shikoai.language";
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const readSaved = (): UiLanguage => (localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "sq");

export function setUiLanguage(language: UiLanguage): void {
  localStorage.setItem(STORAGE_KEY, language);
  for (const listener of listeners) listener();
}

export function useUiLanguage(): UiLanguage {
  return useSyncExternalStore(subscribe, readSaved, () => "sq");
}

export function useMessages(): Messages {
  return MESSAGES[useUiLanguage()];
}
