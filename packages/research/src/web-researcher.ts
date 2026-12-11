import Firecrawl from "@mendable/firecrawl-js";
import { SourceSchema, type Fact, type Research, type Researcher, type Source } from "@shikoai/core";
import { pickFacts } from "./fact-pick";
import type { ResearchCache } from "./research-cache";

/** One search result with its page as markdown. */
export interface FoundPage {
  url: string;
  title: string;
  markdown: string;
}

/** Port: web search that also reads the top pages. */
export interface PageSearch {
  search(query: string): Promise<FoundPage[]>;
}

const PAGES_READ = 2;
const trusted = (url: string) => /wikipedia\.org|britannica\.com|\.edu\b|\.gov\b|museum|unesco\.org|nationalgeographic\.com|history\.com|smithsonian/i.test(url);
const NONE = (kind: Research["kind"]): Research => ({ kind, facts: [], sources: [] });

/**
 * Facts with sources for a factual prompt: one search, the top two pages (trusted hosts first), the
 * fact-like sentences of each. Fiction makes no call. Any error gives no facts; research never throws.
 */
export function createWebResearcher(pages: PageSearch, cache?: ResearchCache): Researcher {
  return {
    async research(prompt, kind) {
      if (kind === "fiction") return NONE("fiction");
      const cached = await cache?.get(prompt);
      if (cached) return cached;
      let found: FoundPage[];
      try {
        found = await pages.search(prompt.slice(0, 200));
      } catch {
        return NONE("factual");
      }
      const top = [...found.filter((p) => trusted(p.url)), ...found.filter((p) => !trusted(p.url))].filter((p) => p.markdown.trim()).slice(0, PAGES_READ);
      const sources: Source[] = top.flatMap((p) => (SourceSchema.safeParse({ title: p.title || p.url, url: p.url }).success ? [{ title: p.title || p.url, url: p.url }] : []));
      const facts: Fact[] = top.filter((p) => sources.some((s) => s.url === p.url)).flatMap((p) => pickFacts(p.markdown, p.url).slice(0, 25)).slice(0, 40);
      const research: Research = { kind: "factual", facts, sources: facts.length ? sources : [] };
      if (facts.length) await cache?.set(prompt, research);
      return research;
    },
  };
}

/** PageSearch on Firecrawl: search with the top results scraped as main-content markdown. */
export function createFirecrawlSearch(apiKey: string): PageSearch {
  const client = new Firecrawl({ apiKey, timeoutMs: 90_000, maxRetries: 1 });
  return {
    async search(query) {
      const data = await client.search(query, { limit: 4, scrapeOptions: { formats: ["markdown"], onlyMainContent: true } });
      return (data.web ?? []).flatMap((result) => {
        const doc = result as { url?: string; title?: string; markdown?: string; metadata?: { title?: string; url?: string; sourceURL?: string } };
        const url = doc.url ?? doc.metadata?.url ?? doc.metadata?.sourceURL;
        return url ? [{ url, title: doc.title ?? doc.metadata?.title ?? url, markdown: doc.markdown ?? "" }] : [];
      });
    },
  };
}
