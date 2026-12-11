"""ShikoAi score: reads a ScoreSpec as JSON on stdin (see src/score-spec.ts) plus "out", writes
<out>/music.wav and <out>/sfx.wav (48 kHz stereo) and prints {"ok": true}."""
import json
import os
import sys
import wave

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from score_parts import SR, boom, clash, drums, heartbeat, impact, lp, motif, pad, place, rng, roar, thud, whoosh  # noqa: E402

# Chord progressions per mood (semitones from D), one chord every 8 s.
CHORDS = {
    "battle": [[-12, 0, 3, 7], [-12, -4, 3, 8], [-14, -2, 5, 10], [-12, 0, 3, 7]],
    "storm": [[-12, 0, 3, 7], [-13, -1, 3, 8], [-12, -4, 3, 8]],
    "night": [[-12, 0, 3, 7], [-14, -2, 2, 7], [-12, -4, 0, 3]],
    "fog": [[-12, 0, 3, 7], [-14, -2, 2, 7]],
    "winter": [[-12, 0, 3, 7], [-16, -4, 3, 8]],
    "haze": [[-12, 0, 3, 7], [-14, -2, 5, 10]],
}
BRIGHT = [[-12, 0, 4, 7], [-14, -2, 2, 9], [-16, -4, 3, 8], [-12, 0, 4, 7, 12]]
WEIGHTS = {"impact": 0.9, "boom": 1.0, "thunder": 0.8, "clash": 0.5, "roar": 1.0, "whoosh": 0.9}


def build(spec):
    dur = spec["seconds"]
    n = int(SR * dur)
    tt = np.arange(n) / SR
    music, fx = np.zeros(n), np.zeros(n)
    chords = CHORDS.get(spec["mood"], BRIGHT)
    for k, a in enumerate(np.arange(0, dur, 8.0)):
        place(music, a, pad(min(8.8, dur - a), chords[k % len(chords)]), 0.010)
    for d in spec["drums"]:
        drums(music, d["from"], d["to"], d["bpm"], d["gain"])
    motif(music, 0.3)
    if dur > 14:
        motif(music, dur - 4.2)
    wind = lp(rng.standard_normal(n), 70) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.09 * tt) ** 2)
    fx += wind * 0.5
    if spec["heartbeat"]:
        for x in np.arange(spec["heartbeat"]["from"], spec["heartbeat"]["to"], 0.8):
            place(fx, x, heartbeat(), 1.1)
            place(fx, x + 0.23, heartbeat(), 0.65)
    for span in spec["hooves"]:
        for x in np.arange(span["from"], span["to"], 1 / 2.3):
            for dt, g in ((0, 1), (0.07, 0.7), (0.15, 0.85)):
                place(fx, x + dt + rng.uniform(0, 0.01), thud(), 0.5 * g)
    sounds = {"impact": impact, "boom": boom, "thunder": boom, "clash": clash, "roar": roar, "whoosh": whoosh}
    for hit in spec["hits"]:
        t0 = hit["t"] - (0.36 if hit["kind"] == "whoosh" else 0)
        place(fx, t0 + (rng.uniform(0, 0.12) if hit["kind"] == "clash" else 0), sounds[hit["kind"]](), WEIGHTS[hit["kind"]])
    for s in spec["silence"]:
        music *= 1 - np.clip((tt - s["from"]) / 0.08, 0, 1) * np.clip((s["to"] - tt) / 0.08, 0, 1) * 0.97
    fade = np.clip((dur - tt) / 2.0, 0, 1)
    return music * fade, fx * fade


def write(path, sig):
    sig = sig / max(1e-9, np.max(np.abs(sig))) * 0.8
    st = np.stack([sig, sig], axis=1)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((st * 32767).astype("<i2").tobytes())


def main():
    spec = json.loads(sys.stdin.read())
    os.makedirs(spec["out"], exist_ok=True)
    music, fx = build(spec)
    write(os.path.join(spec["out"], "music.wav"), music)
    write(os.path.join(spec["out"], "sfx.wav"), fx)
    print(json.dumps({"ok": True}))


main()
