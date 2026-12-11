# Speak the prompt — design (short)

**Why:** people should be able to say their video idea instead of typing it, in Shqip or English, on the front page.

## Approaches

- **A: the browser's own speech recognition (chosen by the owner).** Words appear live while you talk; free; no server work. Works in Chrome, Edge and Safari, not in Firefox; in Chrome the audio goes to Google's speech service; Albanian quality depends on the browser.
- B: record in the browser, ShikoAi's server asks Gemini to write it down. Same everywhere and strong in Albanian, but a 1–3 s wait and one Gemini request per recording. Not chosen.

## Design

- A round **microphone button** in the prompt box's bottom row, just left of the send button. Where the browser has no speech recognition (Firefox), the button is **not shown** at all: no dead button.
- **Language:** the UI language picks it: Shqip → `sq-AL`, English → `en-US`.
- **Live text:** press the mic, talk, and the words appear in the box as you speak, after anything already typed (with a space). Press again to stop; the browser also stops on its own after a pause.
- **Nothing sends by itself.** The person reads the text, fixes it if needed, then presses send or Enter.
- **Listening look:** the mic turns into a red button with a soft pulse, label "Stop listening" / "Ndalo dëgjimin", `aria-pressed`. No pulse with reduced motion. Typing or sending stops listening.
- **Problems:** microphone blocked → one short line under the box ("Microphone is blocked. Allow it in the browser to speak." / Shqip). No speech heard or a network error → it just stops, no message.
- The **500-letter limit** still holds: spoken text is cut at the limit.
- **Privacy page:** one added sentence: with the microphone, the browser's own speech service hears the audio (in Chrome, Google's); ShikoAi never receives or keeps audio, only the text in the box.

## Constraints

- `apps/web` only: no server, pipeline or package change.
- Texts in both `messages-en.ts` and `messages-sq.ts`. Files under 200 lines, functions under 50, strict TypeScript (the browser speech types are declared by hand, no `any`).

## Left to the builder

- The text joining (typed text + spoken text, limit) is a pure function with unit tests; the browser part is a small hook.
- Checked in headless Chrome with a stand-in speech object: button shown, live text, stop, blocked message, hidden when the browser has none, both languages.
