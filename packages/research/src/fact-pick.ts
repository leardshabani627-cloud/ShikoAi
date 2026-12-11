const MAX_FACTS = 40;
const NOISE = /read more|cookie|subscribe|sign in|log in|retrieved|isbn|doi:|copyright|all rights|click|newsletter|advert/i;

/**
 * Markdown to plain text, one paragraph per line: no images or headings, links keep their words,
 * no table bars, quote marks, footnote marks or emphasis.
 */
export function plainText(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*#{1,6}.*$/gm, "\n")
    .replace(/^\s*(\||>|[-*+]\s)/gm, " ")
    .replace(/\[\d+\]|\[citation needed\]|\[[a-z]\]/gi, "")
    .replace(/[*_`]+/g, "")
    .replace(/[ \t]+/g, " ");
}

/** A sentence worth keeping: a number, or a capitalised name after its first word. */
export function isFactLike(sentence: string): boolean {
  if (sentence.length < 30 || sentence.length > 320 || NOISE.test(sentence)) return false;
  if (/https?:|www\./.test(sentence)) return false;
  const rest = sentence.split(" ").slice(1).join(" ");
  return /\d/.test(sentence) || /\p{Lu}\p{Ll}{2,}/u.test(rest);
}

/** The fact-like sentences of a page, each with where it came from (at most 40). */
export function pickFacts(markdown: string, sourceUrl: string): { text: string; sourceUrl: string }[] {
  const sentences = plainText(markdown)
    .split(/\n+/)
    .flatMap((line) => line.match(/[^.!?]+[.!?]+/g) ?? []);
  const seen = new Set<string>();
  const facts: { text: string; sourceUrl: string }[] = [];
  for (const raw of sentences) {
    const text = raw.trim();
    if (!isFactLike(text) || seen.has(text)) continue;
    seen.add(text);
    facts.push({ text, sourceUrl });
    if (facts.length === MAX_FACTS) break;
  }
  return facts;
}
