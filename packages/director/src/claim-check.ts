import type { Claim, Research, Script } from "@shikoai/core";

const numbersIn = (text: string) => (text.match(/\d[\d,.]*\d|\d/g) ?? []).map((n) => n.replace(/[,.]/g, ""));
const namesIn = (text: string) => (text.match(/\p{Lu}[\p{L}'-]{3,}/gu) ?? []).map((n) => n.toLowerCase());

/**
 * True when the research backs a claim: every number in it appears in one fact, and at least half of its
 * capitalised names appear somewhere in the facts. A claim with neither is backed when any fact shares a word.
 */
export function isBacked(claim: string, research: Research): boolean {
  const facts = research.facts.map((fact) => fact.text);
  if (facts.length === 0) return false;
  const all = facts.join(" ").toLowerCase();
  const numbers = numbersIn(claim);
  const names = namesIn(claim);

  if (numbers.length > 0) {
    const factNumbers = facts.map((fact) => new Set(numbersIn(fact)));
    if (!numbers.every((n) => factNumbers.some((set) => set.has(n)))) return false;
  }
  if (names.length > 0) return names.filter((name) => all.includes(name)).length * 2 >= names.length;
  if (numbers.length > 0) return true;
  return claim.toLowerCase().split(/\W+/).some((word) => word.length > 4 && all.includes(word));
}

/**
 * The claim check: a claim the research doesn't back is told as a legend, never as fact. Fiction has no
 * claims to check. The caption lists only the sources the research found, never ones the model wrote.
 */
export function checkClaims(script: Script, research: Research): Script {
  if (research.kind === "fiction" || script.fiction) return { ...script, caption: { ...script.caption, sources: [] } };
  const claims: Claim[] = script.claims.map((claim) => ({
    text: claim.text,
    status: claim.status === "sourced" && isBacked(claim.text, research) ? "sourced" : "legend",
  }));
  return { ...script, claims, caption: { ...script.caption, sources: research.sources } };
}

/** The claims told as legends; the shot director stamps their lines. */
export const legendClaims = (script: Script): string[] => script.claims.filter((c) => c.status === "legend").map((c) => c.text);
