# @shikoai/audio

Everything you hear in a ShikoAi video, made locally and for free.

| Export | Does |
| --- | --- |
| `createKokoroVoice({ run })` | Kokoro reads the script's spoken lines (`python/speak.py`); each display word is timed inside its line (`timeWords`). Speeds 1.05 → 1.15× until it fits, else `VoiceTooLongError`. |
| `createCodeScore({ run })` | Music (choir pad, war drums, a plucked motif) and effects (whooshes on cuts, heartbeat, hooves, clashes, booms, thunder, impacts) synthesised by `python/score.py` from `scoreSpecFor(shots, voice, mood, seconds)`. |
| `mixAndMux(input)` | FFmpeg: voice on top, music −13.5 dB ducked under it, effects −15 dB; two-pass loudnorm to −14 LUFS / −1.5 dBTP; muxed under the silent MP4. |
| `createPythonRunner(python)` | Runs the package's Python scripts with a JSON job on stdin. |

Needs a Python with `kokoro_onnx`, `numpy` and `soundfile` (`KOKORO_PYTHON` in `.env`, default `videos/.venv-tts`), the Kokoro model files in `~/.cache/kokoro`, and FFmpeg on PATH.

Try it: `pnpm --filter @shikoai/audio voice:sample` and `score:sample` (write to `output/`).

The synth code is ported from the owner's own Skanderbeg score (`videos/skanderbeg/audio/make_music.py`).
