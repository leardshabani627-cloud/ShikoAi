import type { Product } from "@shikoai/core";

/** The two lines of copy that are checked: what the shopper reads on screen. */
export interface CopyLines {
  slogan: string;
  shortDescription: string;
}

interface ClaimRule {
  /** How a problem reads, after the field name, e.g. `mentions a price or currency`. */
  says: string;
  pattern: RegExp;
}

/** Whole words or phrases, case-insensitive, with letter boundaries that also work for ë and ç. */
const wordsPattern = (words: readonly string[]) =>
  new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.join("|")})(?![\\p{L}\\p{N}])`, "giu");

// The price is already on screen and offers are the shop's to make, so copy never mentions either.
const PRICE_RULE: ClaimRule = {
  says: "mentions a price or currency",
  pattern: /[€$£¥₺₽₹]|(?<![\p{L}\p{N}])(?:eur|euro|euros|usd|dollars?|gbp|lek|lekë|leke|denarë?)(?![\p{L}\p{N}])/giu,
};

const PERCENT_RULE: ClaimRule = { says: "mentions a percentage", pattern: /%|per ?cent|përqind/giu };

// Each of these is allowed when the product data itself says it.
const SOURCE_CHECKED_RULES: readonly ClaimRule[] = [
  {
    says: "promises an offer",
    pattern: wordsPattern([
      "sale", "on sale", "discount(?:s|ed)?", "deals?", "special offer", "free shipping", "free delivery",
      "for free", "half price", "limited time", "today only", "clearance", "bargain", "cheap(?:er|est)?",
      "zbritj(?:e|a|en|et)", "ulje çmimi", "ofert(?:ë|e|a|ën|at)", "falas", "gjysmë çmimi", "vetëm sot",
      "kohë të kufizuar", "çmim(?:i)? i ulët", "më lirë",
    ]),
  },
  {
    says: "makes a ranking or guarantee",
    pattern: wordsPattern([
      "the best", "best[- ]?sell(?:er|ers|ing)", "number one", "no\\. ?1", "#1", "award[- ]winning",
      "clinically proven", "guarantee[ds]?", "më i miri", "më e mira", "më të mirët", "më të mirat",
      "numri një", "nr\\. ?1", "fitues(?:e|i)?", "i garantuar", "e garantuar", "garanci", "i provuar klinikisht",
    ]),
  },
];

const NUMBER_PATTERN = /\p{N}+(?:[.,]\p{N}+)*/gu;

/**
 * Prices, offers, rankings and numbers in the copy that the product data does not back up.
 * Each problem names the field and what was found, so a second try can fix exactly that.
 */
export function findInventedClaims(copy: CopyLines, product: Product): string[] {
  const source = `${product.name} ${product.description}`.toLowerCase();
  const fields = [
    ["slogan", copy.slogan],
    ["shortDescription", copy.shortDescription],
  ] as const;

  return fields.flatMap(([field, text]) => [
    ...matchesOf(PRICE_RULE, text).map((found) => `${field} ${PRICE_RULE.says} ("${found}")`),
    ...matchesOf(PERCENT_RULE, text).map((found) => `${field} ${PERCENT_RULE.says} ("${found}")`),
    ...SOURCE_CHECKED_RULES.flatMap((rule) =>
      matchesOf(rule, text)
        .filter((found) => !source.includes(found.toLowerCase()))
        .map((found) => `${field} ${rule.says} ("${found}") that the product data does not state`),
    ),
    ...numbersNotIn(source, text).map((found) => `${field} uses the number "${found}", which is not in the product data`),
  ]);
}

function matchesOf(rule: ClaimRule, text: string): string[] {
  return [...new Set(Array.from(text.matchAll(rule.pattern), (match) => match[0]))];
}

function numbersNotIn(source: string, text: string): string[] {
  const sourceNumbers = new Set(Array.from(source.matchAll(NUMBER_PATTERN), (match) => match[0]));
  const found = Array.from(text.matchAll(NUMBER_PATTERN), (match) => match[0]);
  return [...new Set(found.filter((number) => !sourceNumbers.has(number)))];
}
