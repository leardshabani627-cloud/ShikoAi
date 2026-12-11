// Writes a 28 s sample score: pnpm --filter @shikoai/audio score:sample
import path from "node:path";
import { createCodeScore, createPythonRunner } from "../src/index";

const root = path.resolve(import.meta.dirname, "../../..");
const python = process.env.KOKORO_PYTHON || path.join(root, "videos/.venv-tts/Scripts/python.exe");
const words = [1, 2, 3, 4, 5].map((line) => ({ w: "Word", s: line * 5, e: line * 5 + 0.5, line }));
const shot = (cueLine: number, extra: object = {}) => ({
  cueLine, cueWord: "Word", set: "valley", camera: "aerial-drift", mood: "sunset" as const,
  actors: [] as string[], options: {}, letterbox: false, ...extra,
});
const files = await createCodeScore({ run: createPythonRunner(python) }).compose({
  shots: { shots: [shot(1), shot(2, { set: "battlefield", actors: ["cavalry"] }), shot(3, { overlay: { kind: "wait", text: "WAIT." } }), shot(4, { actors: ["cannons"] }), shot(5)] },
  voice: { wavPath: "", words, segments: [{ start: 0, end: 1, text: "" }], durationSeconds: 28 },
  mood: "battle",
  seconds: 28,
  dir: path.join(root, "output/score-sample"),
});
console.log(files);
