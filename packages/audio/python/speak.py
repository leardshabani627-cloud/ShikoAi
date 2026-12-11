"""ShikoAi voice: Kokoro (local, free). Reads one JSON object on stdin:
  {"lines": [spoken text, ...], "pauses": [seconds after each line], "voice": "am_onyx", "speed": 1.05,
   "leadIn": 0.25, "out": "<dir>", "models": "<dir with kokoro-v1.0.onnx and voices-v1.0.bin>"}
Writes <out>/voice.wav (24 kHz mono) and prints one JSON line: {"spans": [{"start", "end"}], "duration"}."""
import json
import os
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

SR = 24000


def voiced_span(audio, threshold=0.01):
    idx = np.where(np.abs(audio) > threshold)[0]
    if len(idx) == 0:
        return 0, len(audio)
    pad = int(0.03 * SR)
    return max(0, idx[0] - pad), min(len(audio), idx[-1] + pad)


def main():
    job = json.loads(sys.stdin.read())
    kokoro = Kokoro(os.path.join(job["models"], "kokoro-v1.0.onnx"), os.path.join(job["models"], "voices-v1.0.bin"))
    out = [np.zeros(int(job["leadIn"] * SR), dtype=np.float32)]
    spans, t = [], job["leadIn"]
    for line, pause in zip(job["lines"], job["pauses"]):
        audio, _ = kokoro.create(line, voice=job["voice"], speed=job["speed"], lang="en-us")
        a, b = voiced_span(audio)
        audio = audio[a:b].astype(np.float32)
        dur = len(audio) / SR
        spans.append({"start": round(t, 3), "end": round(t + dur, 3)})
        out += [audio, np.zeros(int(pause * SR), dtype=np.float32)]
        t += dur + pause
    os.makedirs(job["out"], exist_ok=True)
    sf.write(os.path.join(job["out"], "voice.wav"), np.concatenate(out), SR)
    print(json.dumps({"spans": spans, "duration": round(t, 3)}))


main()
