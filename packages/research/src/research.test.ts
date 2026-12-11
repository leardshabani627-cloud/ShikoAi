import { describe, expect, it, vi } from "vitest";
import { pickFacts } from "./fact-pick";
import { createWebResearcher, type PageSearch } from "./web-researcher";

const page = { url: "https://en.wikipedia.org/wiki/Skanderbeg", title: "Skanderbeg", markdown: "## Life\nOn 28 November 1443 he took Krujë.[3] Read more about it on our 2024 newsletter page. Short." };

describe("research", () => {
  it("makes no web call for fiction", async () => {
    const search = vi.fn<PageSearch["search"]>();
    expect(await createWebResearcher({ search }).research("What if Rome never fell", "fiction")).toEqual({ kind: "fiction", facts: [], sources: [] });
    expect(search).not.toHaveBeenCalled();
  });

  it("gives no facts, not an error, when the search fails or finds nothing", async () => {
    const failing = createWebResearcher({ search: () => Promise.reject(new Error("402")) });
    expect(await failing.research("Skanderbeg", "factual")).toEqual({ kind: "factual", facts: [], sources: [] });
    expect(await createWebResearcher({ search: async () => [] }).research("Skanderbeg", "factual")).toEqual({ kind: "factual", facts: [], sources: [] });
  });

  it("keeps fact sentences with their source and drops page noise", async () => {
    expect(pickFacts(page.markdown, page.url)).toEqual([{ text: "On 28 November 1443 he took Krujë.", sourceUrl: page.url }]);
    const research = await createWebResearcher({ search: async () => [page] }).research("Skanderbeg", "factual");
    expect(research.sources).toEqual([{ title: "Skanderbeg", url: page.url }]);
  });
});
