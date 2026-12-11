# Speak the prompt Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A microphone button in the prompt box that turns speech into live text in the box, in Shqip or English, with the browser's own speech recognition.

**Architecture:** A pure text module (join typed + spoken text, pick the speech language) with unit tests; a hand-typed wrapper around the browser's `SpeechRecognition`; a `useSpeechInput` hook; a `MicButton` in `PromptBox`. `apps/web` only.

**Tech Stack:** Next.js 16 App Router, React 19 (`useSyncExternalStore`), Tailwind v4, Vitest, headless Chrome (puppeteer-core) for the browser check.

**Spec:** docs/superpowers/specs/2026-12-11-voice-prompt-design.md

## Global Constraints

- `apps/web` only: no server, pipeline or package change.
- Shqip → `sq-AL`, English → `en-US`.
- Nothing sends by itself; spoken text is cut at the 500-letter limit.
- No mic button where the browser has no speech recognition.
- Texts in `messages-en.ts` and `messages-sq.ts`; files < 200 lines, functions < 50; no `any`, no `@ts-ignore`.
- No commits unless the owner asks (as in the earlier plans on main).

## Review Focus

- Server render vs browser: the button must not cause a hydration mismatch (support is known only in the browser) → `useSyncExternalStore` with a server snapshot of `false`.
- Speaking a second time keeps the first spoken text and adds after it (the base is taken when listening starts).
- Typing while listening stops listening, so the next result can't overwrite what was typed.
- Switching the UI language while listening stops listening (the old language would keep going).
- Leaving the page while listening stops the recognition (unmount cleanup).

---

### Task 1: The spoken text rules

**Files:**
- Create: `apps/web/src/lib/spoken-prompt.ts`
- Test: `apps/web/src/lib/spoken-prompt.test.ts`

**Interfaces:**
- Produces: `joinSpoken(typed: string, spoken: string, max: number): string`, `speechLanguage(ui: UiLanguage): "sq-AL" | "en-US"`.

- [ ] **Step 1: Write the failing tests**

```ts
expect(joinSpoken("", " a video about Rome ", 500)).toBe("a video about Rome");
expect(joinSpoken("History:", "the fall of Rome", 500)).toBe("History: the fall of Rome");
expect(joinSpoken("Rome ", "fell", 500)).toBe("Rome fell");            // no double space
expect(joinSpoken("abc", "", 500)).toBe("abc");                         // nothing heard yet
expect(joinSpoken("abcd", "efgh", 6)).toBe("abcd e");                    // cut at the limit
expect(speechLanguage("sq")).toBe("sq-AL"); expect(speechLanguage("en")).toBe("en-US");
```

- [ ] **Step 2:** `pnpm --filter web exec vitest run src/lib/spoken-prompt.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement both functions.
- [ ] **Step 4:** Same command → PASS.

### Task 2: The microphone in the prompt box

**Files:**
- Create: `apps/web/src/lib/speech-recognition.ts` (hand-written types for the parts used: `start`, `stop`, `abort`, `lang`, `continuous`, `interimResults`, `onresult`, `onerror`, `onend`; `findSpeechRecognition(): SpeechRecognitionConstructor | undefined` from `window.SpeechRecognition ?? window.webkitSpeechRecognition`)
- Create: `apps/web/src/lib/use-speech-input.ts`
- Create: `apps/web/src/components/mic-button.tsx`
- Modify: `apps/web/src/components/prompt-box.tsx`, `src/lib/messages.ts`, `messages-en.ts`, `messages-sq.ts`, `src/app/globals.css`, `apps/web/README.md`

**Interfaces:**
- Consumes: Task 1.
- Produces: `useSpeechInput(options: { language: UiLanguage; text: string; max: number; onText(text: string): void }): { supported: boolean; listening: boolean; blocked: boolean; start(): void; stop(): void }`.

- [ ] **Step 1:** The hook: `continuous = true`, `interimResults = true`; at `start` keep the box text as the base; on every result, join the base with all results so far (final + interim) and call `onText`. `onerror` with `not-allowed` or `service-not-allowed` → `blocked = true`; any other error or `onend` → not listening. Stop on language change and on unmount.
- [ ] **Step 2:** Texts: `prompt.speak` ("Speak your idea" / "Thuaje idenë me zë"), `prompt.stopSpeaking` ("Stop listening" / "Ndalo dëgjimin"), `prompt.micBlocked` ("Microphone is blocked. Allow it in the browser to speak." / "Mikrofoni është i bllokuar. Lejoje te shfletuesi për të folur."). Privacy section "Speaking instead of typing" / "Të folurit në vend të shkrimit": the browser's own speech service hears the audio (in Chrome, Google's); ShikoAi gets only the text in the box, never the audio.
- [ ] **Step 3:** `MicButton` (size-9 round, mic icon; listening → red `bg-danger` with `.mic-pulse`, `aria-pressed`, label from the texts). `PromptBox`: button left of send, rendered only when `supported`; typing or submitting stops listening; the blocked line (`role="alert"`) under the form. `.mic-pulse` keyframes in globals.css, none under `prefers-reduced-motion`.
- [ ] **Step 4:** `pnpm typecheck`, `pnpm lint`, `pnpm test` → all pass.

### Task 3: Check it in the browser

- [ ] **Step 1:** Headless Chrome on the dev server with a stand-in `SpeechRecognition` (injected before the page loads) that records `lang` and lets the test fire results and errors: button shown; press → `lang` is `sq-AL` (then `en-US` after switching to EN); a result fills the box live after typed text; press again stops; a `not-allowed` error shows the blocked line in the current language; with no `SpeechRecognition` on the page there is no button; no console errors; no hydration warning.
- [ ] **Step 2:** One screenshot of the listening state for the owner.
