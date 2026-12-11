// Speaks two sample lines with Kokoro: pnpm --filter @shikoai/audio voice:sample
import path from "node:path";
import { createKokoroVoice, createPythonRunner } from "../src/index";

const root = path.resolve(import.meta.dirname, "../../..");
const python = process.env.KOKORO_PYTHON || path.join(root, "videos/.venv-tts/Scripts/python.exe");
const voice = createKokoroVoice({ run: createPythonRunner(python) });
const track = await voice.speak(
  [
    { display: "In 1443, Krujë rose.", spoken: "In fourteen forty-three, Krooyuh rose." },
    { display: "WAIT.", spoken: "Wait." },
  ],
  { maxSeconds: 30, dir: path.join(root, "output/voice-sample") },
);
console.log(JSON.stringify(track, null, 1));
