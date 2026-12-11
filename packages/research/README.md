# @shikoai/research

Finds facts and sources for a factual prompt. It implements the `Researcher` port from core.

```ts
import { createFileResearchCache, createFirecrawlSearch, createWebResearcher } from "@shikoai/research";

const researcher = createWebResearcher(createFirecrawlSearch(apiKey), createFileResearchCache(".cache/research"));
await researcher.research(prompt, "factual"); // { kind, facts: [{ text, sourceUrl }], sources: [{ title, url }] }
await researcher.research(prompt, "fiction"); // no call; empty facts and sources
```

- `createFirecrawlSearch(apiKey)`: Firecrawl search, 4 results with their page markdown.
- `createWebResearcher(search, cache?)`: trusted hosts first (Wikipedia, Britannica and the like), the top 2 pages, at most 25 facts per page and 40 in all. A failed search gives empty facts: the script then tells unsure claims as legends.
- `pickFacts(markdown)`: plain sentences that carry a fact (a number, a date, a name), headings and link lists dropped.
- `createFileResearchCache(dir)`: 24 h, keyed by a hash of the prompt.

Without `FIRECRAWL_API_KEY` the pipeline passes a search that finds nothing.
