/**
 * The browser's own speech recognition, typed by hand: TypeScript's DOM library has its events but not
 * the recognizer. Chrome and Edge name it webkitSpeechRecognition, Safari has both, Firefox has none.
 */
export interface SpeechListener {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export type SpeechListenerConstructor = new () => SpeechListener;

interface WindowWithSpeech {
  SpeechRecognition?: SpeechListenerConstructor;
  webkitSpeechRecognition?: SpeechListenerConstructor;
}

/** The recognizer this browser has, or undefined (Firefox, or on the server). */
export function findSpeechListener(): SpeechListenerConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  const speech = window as unknown as WindowWithSpeech;
  return speech.SpeechRecognition ?? speech.webkitSpeechRecognition;
}

/** The errors that mean the microphone is not allowed (by the person or by the browser). */
export const isBlocked = (error: string) => error === "not-allowed" || error === "service-not-allowed";
