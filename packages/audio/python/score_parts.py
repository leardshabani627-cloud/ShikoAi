"""Instruments and effects for the ShikoAi score, synthesised with numpy (ported from the owner's
Skanderbeg score). Every function returns a mono float array at SR; place() mixes it into a bed."""
import numpy as np

SR = 48000
rng = np.random.default_rng(1443)


def noise(d):
    return rng.standard_normal(int(d * SR))


def lp(x, k):
    return np.convolve(x, np.ones(k) / k, "same")


def place(bed, t0, sig, g=1.0):
    i = int(t0 * SR)
    n = min(len(sig), len(bed) - i)
    if n > 0 and i >= 0:
        bed[i:i + n] += sig[:n] * g


def hz(semitones, root=146.83):
    return root * 2 ** (semitones / 12)


def pad(d, chord, fade=1.2):
    t = np.arange(int(d * SR)) / SR
    sig = np.zeros(len(t))
    for c in chord:
        for det in (-0.25, 0.0, 0.3):
            f = hz(c) * 2 ** (det / 12)
            sig += sum(np.sin(2 * np.pi * f * h * t) / h for h in (1, 2, 3, 4))
    return lp(sig, 24) * np.clip(t / fade, 0, 1) * np.clip((d - t) / fade, 0, 1)


def tom(f, g, d=0.6):
    t = np.arange(int(d * SR)) / SR
    body = np.sin(2 * np.pi * f * t * (1 + 0.6 * np.exp(-t * 18))) * np.exp(-t * 7)
    return g * body + g * 0.3 * lp(noise(d), 8)[:len(t)] * np.exp(-t * 30)


PATTERN = [(0, 55, 1), (0.5, 55, 0.6), (1, 90, 0.5), (1.5, 55, 0.8), (1.75, 55, 0.5), (2, 55, 1), (3, 90, 0.7), (3.5, 120, 0.4)]


def drums(bed, a, b, bpm, g):
    beat, t0 = 60 / bpm, a
    while t0 < b:
        for dt, f, gg in PATTERN:
            if t0 + dt * beat < b:
                place(bed, t0 + dt * beat, tom(f, 0.5 * gg * g))
        t0 += 4 * beat


def pluck(f, g, d=1.3):
    t = np.arange(int(d * SR)) / SR
    return g * sum(np.sin(2 * np.pi * f * h * t) / h ** 1.3 for h in (1, 2, 3, 4, 5)) * np.exp(-t * 3) * np.minimum(1, t / 0.003)


MOTIF = [(0, 0.0), (3, 0.28), (5, 0.56), (3, 0.84), (1, 1.12), (0, 1.4), (-2, 1.96), (0, 2.24)]


def motif(bed, a, shift=12):
    for s, dt in MOTIF:
        place(bed, a + dt, pluck(hz(s + shift), 0.06))


def heartbeat():
    t = np.arange(int(0.35 * SR)) / SR
    return np.sin(2 * np.pi * 50 * t) * np.exp(-t * 18)


def thud():
    t = np.arange(int(0.08 * SR)) / SR
    return np.sin(2 * np.pi * 90 * t) * np.exp(-t * 60) + 0.4 * lp(noise(0.08), 4)[:len(t)] * np.exp(-t * 80)


def clash():
    t = np.arange(int(0.5 * SR)) / SR
    ring = sum(np.sin(2 * np.pi * f * t) for f in (1830, 2470, 3320, 4100)) * np.exp(-t * 11)
    return ring * 0.25 + noise(0.5) * np.exp(-t * 40) * 0.6


def roar(d=3.0):
    t = np.arange(int(d * SR)) / SR
    return lp(noise(d), 14) * np.sin(np.pi * t / d) ** 0.7 * 1.6


def boom():
    t = np.arange(int(2.4 * SR)) / SR
    return (np.sin(2 * np.pi * 38 * t * (1 + np.exp(-t * 6))) * 1.4 + lp(noise(2.4), 200)[:len(t)] * 7) * np.exp(-t * 2.4)


def impact():
    t = np.arange(int(1.2 * SR)) / SR
    return np.sin(2 * np.pi * 48 * t * (1 + 0.8 * np.exp(-t * 9))) * np.exp(-t * 4) * 1.2 + lp(noise(1.2), 30)[:len(t)] * np.exp(-t * 12)


def whoosh(d=0.45):
    t = np.arange(int(d * SR)) / SR
    return lp(noise(d), 10) * np.sin(np.pi * t / d) ** 2
