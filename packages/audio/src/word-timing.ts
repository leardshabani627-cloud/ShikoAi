import { wordKey, type ScriptLine, type Segment, type WordTiming } from "@shikoai/core";

export interface WeightedWord {
  /** The display word, as the captions show it. */
  w: string;
  /** Share of the line's speaking time, in spoken letters. */
  weight: number;
}

/** How long a spoken word takes, relatively: its letters plus a gap. */
function spokenWeight(word: string): number {
  return wordKey(word).length + 1.5;
}

/** A guess for a display word that has no spoken twin: digits are said with several letters each. */
function displayGuess(word: string): number {
  const letters = word.replace(/[^\p{L}]/gu, "").length;
  const digits = word.replace(/[^\p{N}]/gu, "").length;
  return letters + digits * 3 + 1.5;
}

/** Spreads `weight` over `targets` (display word indexes) in proportion to their guesses. */
function spread(weights: number[], targets: number[], weight: number, words: string[]): void {
  const guesses = targets.map((index) => displayGuess(words[index] ?? ""));
  const total = guesses.reduce((sum, guess) => sum + guess, 0);
  targets.forEach((index, k) => {
    weights[index] = (weights[index] ?? 0) + (weight * (guesses[k] ?? 0)) / total;
  });
}

/**
 * The display words of a line, each weighted by how long the voice spends on it. Words that appear in
 * both forms ("Krujë" / "Krujë") take their spoken twin's weight; the spoken words in between (e.g.
 * "fourteen forty-three" for "1443,") are shared by the display words in between.
 */
export function tokensOf(line: ScriptLine): WeightedWord[] {
  const display = line.display.split(/\s+/).filter(Boolean);
  const spoken = line.spoken.split(/\s+/).filter(Boolean);
  const weights = display.map(() => 0);
  let pendingDisplay: number[] = [];
  let pendingWeight = 0;
  let next = 0;

  const settle = (fallback: number) => {
    if (pendingWeight === 0) return;
    spread(weights, pendingDisplay.length > 0 ? pendingDisplay : [fallback], pendingWeight, display);
    pendingDisplay = [];
    pendingWeight = 0;
  };

  display.forEach((word, index) => {
    const key = wordKey(word);
    const match = key ? spoken.findIndex((candidate, k) => k >= next && k < next + 8 && wordKey(candidate) === key) : -1;
    if (match < 0) {
      pendingDisplay.push(index);
      return;
    }
    pendingWeight += spoken.slice(next, match).reduce((sum, w) => sum + spokenWeight(w), 0);
    settle(index);
    weights[index] = (weights[index] ?? 0) + spokenWeight(spoken[match] ?? "");
    next = match + 1;
  });
  pendingWeight += spoken.slice(next).reduce((sum, w) => sum + spokenWeight(w), 0);
  settle(display.length - 1);

  return display.map((w, index) => ({ w, weight: Math.max(weights[index] ?? 0, 0.5) }));
}

/** Times every display word inside the spoken span of its line. */
export function timeWords(
  lines: readonly ScriptLine[],
  spans: readonly { start: number; end: number }[],
): { words: WordTiming[]; segments: Segment[] } {
  const words: WordTiming[] = [];
  const segments: Segment[] = [];

  lines.forEach((line, index) => {
    const span = spans[index];
    if (!span) throw new Error(`No voice span for line ${index + 1}`);
    const tokens = tokensOf(line);
    const total = tokens.reduce((sum, token) => sum + token.weight, 0);
    const duration = span.end - span.start;
    let done = 0;
    for (const token of tokens) {
      const s = span.start + (duration * done) / total;
      done += token.weight;
      words.push({ w: token.w, s: round(s), e: round(span.start + (duration * done) / total), line: index + 1 });
    }
    segments.push({ start: span.start, end: span.end, text: line.display });
  });

  return { words, segments };
}

function round(seconds: number): number {
  return Math.round(seconds * 1000) / 1000;
}
