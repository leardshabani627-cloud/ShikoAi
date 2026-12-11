"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { UiLanguage } from "./messages";
import { findSpeechListener, isBlocked, type SpeechListener } from "./speech-recognition";
import { heardWords, joinSpoken, speechLanguage } from "./spoken-prompt";

interface SpeechInputOptions {
  language: UiLanguage;
  /** The box text now: what is spoken goes after it. */
  text: string;
  max: number;
  onText: (text: string) => void;
}

export interface SpeechInput {
  /** False on the server and in browsers without speech recognition: then there is no mic button. */
  supported: boolean;
  listening: boolean;
  /** The microphone was refused; cleared when listening starts again. */
  blocked: boolean;
  start(): void;
  stop(): void;
}

const noSubscription = () => () => {};

/** Speech to text in the box, live, with the browser's own recognizer. Stops on a language change and on unmount. */
export function useSpeechInput({ language, text, max, onText }: SpeechInputOptions): SpeechInput {
  const supported = useSyncExternalStore(noSubscription, () => findSpeechListener() !== undefined, () => false);
  const [listening, setListening] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const active = useRef<SpeechListener | null>(null);
  const latest = useRef({ text, onText });
  useEffect(() => {
    latest.current = { text, onText };
  });

  const stop = useCallback(() => {
    const listener = active.current;
    active.current = null;
    listener?.stop();
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Listener = findSpeechListener();
    if (!Listener) return;
    stop();
    const listener = new Listener();
    const base = latest.current.text;
    const ended = () => {
      if (active.current !== listener) return;
      active.current = null;
      setListening(false);
    };
    listener.lang = speechLanguage(language);
    listener.continuous = true;
    listener.interimResults = true;
    listener.onresult = (event) => {
      if (active.current === listener) latest.current.onText(joinSpoken(base, heardWords(event.results), max));
    };
    listener.onerror = (event) => {
      if (active.current === listener && isBlocked(event.error)) setBlocked(true);
      ended();
    };
    listener.onend = ended;
    active.current = listener;
    setBlocked(false);
    setListening(true);
    try {
      listener.start();
    } catch {
      ended();
    }
  }, [language, max, stop]);

  useEffect(() => stop, [language, stop]);

  return { supported, listening, blocked, start, stop };
}
