import type { Product, Style } from "@shikoai/core";
import { describe, expect, it, vi } from "vitest";
import type { CopyModel, CopyModelReply } from "./copy-model";
import { createCopywriter } from "./copywriter";
import { SAFE_BRAND_COLOR } from "./safe-default-copy";
import type { SloganRequest } from "./slogan-prompt";

const product: Product = {
  url: "https://shop.example.com/products/tree-runner",
  name: "Tree Runner NZ",
  price: 70,
  currency: "USD",
  images: ["https://cdn.example.com/runner.jpg"],
  description: "A light, breathable everyday sneaker made with eucalyptus tree fibre.",
};

const STYLES: Style[] = [
  { id: "clean", name: "Clean", description: "White and minimal." },
  { id: "bold", name: "Bold", description: "Loud and fast." },
  { id: "luxury", name: "Luxury", description: "Dark and slow." },
];

const goodCopy = {
  slogan: "Hapi yt i lehtë çdo ditë",
  shortDescription: "Atlete të lehta që marrin frymë, për çdo ditë.",
  styleId: "clean",
  brandColor: "#C8B89A",
};

const answer = (copy: object): CopyModelReply => ({ text: JSON.stringify(copy), ending: "complete" });

/** A fake model that gives these replies in order (an Error is thrown) and records each request. */
function modelReplying(...replies: (CopyModelReply | Error)[]) {
  const requests: SloganRequest[] = [];
  const model: CopyModel = {
    complete: vi.fn(async (request: SloganRequest) => {
      requests.push(request);
      const reply = replies[requests.length - 1];
      if (!reply) throw new Error("no more replies");
      if (reply instanceof Error) throw reply;
      return reply;
    }),
  };
  return { model, requests };
}

const write = (model: CopyModel, language: "sq" | "en" = "sq") =>
  createCopywriter({ model, styles: STYLES, busyRetryDelayMs: 0 }).write({ product, language });

describe("copywriter", () => {
  it("returns the model's copy when the first answer is valid", async () => {
    const { model, requests } = modelReplying(answer(goodCopy));

    expect(await write(model)).toEqual({ copy: goodCopy, source: "model", attempts: 1, problems: [] });
    expect(requests).toHaveLength(1);
  });

  it("asks once more with what was wrong, and uses the second answer", async () => {
    const { model, requests } = modelReplying(
      answer({ ...goodCopy, slogan: "Hapi yt më i lehtë për çdo ditë të javës" }),
      answer(goodCopy),
    );

    const result = await write(model);

    expect(result).toMatchObject({ copy: goodCopy, source: "model", attempts: 2 });
    expect(result.problems).toEqual(["slogan: At most 6 words (got 10)"]);
    expect(requests[1]?.user).toContain("Your previous answer was rejected:\n- slogan: At most 6 words (got 10)");
  });

  it("falls back to safe default copy after two unusable answers", async () => {
    const { model } = modelReplying({ text: "Sure! Here is a slogan", ending: "complete" }, answer({ ...goodCopy, brandColor: "beige" }));

    const result = await write(model);

    expect(result).toEqual({
      copy: { slogan: "Zbuloje tani", shortDescription: "Tree Runner NZ", styleId: "clean", brandColor: SAFE_BRAND_COLOR },
      source: "fallback",
      attempts: 2,
      problems: ["the answer was not valid JSON", "brandColor: Use a #RRGGBB colour"],
    });
  });

  it("rejects a price, a discount and a made-up number, then uses the corrected answer", async () => {
    const { model } = modelReplying(
      answer({ ...goodCopy, slogan: "Vetëm 70 $ me zbritje", shortDescription: "50% më lehtë se të tjerat." }),
      answer(goodCopy),
    );

    const result = await write(model);

    expect(result.source).toBe("model");
    expect(result.problems).toEqual([
      'slogan mentions a price or currency ("$")',
      'slogan promises an offer ("zbritje") that the product data does not state',
      'slogan uses the number "70", which is not in the product data',
      'shortDescription mentions a percentage ("%")',
      'shortDescription uses the number "50", which is not in the product data',
    ]);
  });

  it("treats a refusal and a cut-off answer as unusable", async () => {
    const { model } = modelReplying({ text: null, ending: "refused", reason: "SAFETY" }, { text: '{"slogan": "Hap', ending: "cut-off" });

    const result = await write(model, "en");

    expect(result).toMatchObject({ source: "fallback", copy: { slogan: "Discover it now" } });
    expect(result.problems).toEqual([
      "the model declined to answer (SAFETY)",
      "the answer was cut off before it was complete",
    ]);
  });

  it("refuses a style it did not offer", async () => {
    const styles = STYLES.filter((style) => style.id === "clean");
    const onlyClean = createCopywriter({ model: modelReplying(answer({ ...goodCopy, styleId: "luxury" })).model, styles, busyRetryDelayMs: 0 });

    const result = await onlyClean.write({ product, language: "sq" });

    expect(result.problems[0]).toBe('styleId: "luxury" is not one of the styles offered (clean)');
  });

  it("asks once more when the model can't be reached, and uses that answer", async () => {
    const { model, requests } = modelReplying(new Error("503 high demand"), answer(goodCopy));

    const result = await write(model);

    expect(result).toMatchObject({ copy: goodCopy, source: "model", attempts: 1, problems: ["the model could not be reached: 503 high demand"] });
    expect(requests).toHaveLength(2);
  });

  it("never throws: when the model can't be reached twice, the safe default is used", async () => {
    const { model, requests } = modelReplying(new Error("401 invalid x-api-key"), new Error("401 invalid x-api-key"));

    const result = await write(model);

    expect(result).toMatchObject({ source: "fallback", attempts: 1 });
    expect(result.problems).toEqual([
      "the model could not be reached: 401 invalid x-api-key",
      "the model could not be reached: 401 invalid x-api-key",
    ]);
    expect(requests).toHaveLength(2);
  });
});

describe("slogan request", () => {
  it("carries the product data, the styles and the Albanian guide", async () => {
    const { model, requests } = modelReplying(answer(goodCopy));
    await write(model, "sq");

    const [request] = requests;
    expect(request?.system).toContain("Language: Albanian (shqip)");
    expect(request?.system).toContain("Never mention a price");
    expect(request?.user).toContain("Write the promo text in Albanian (sq).");
    expect(request?.user).toContain('"name": "Tree Runner NZ"');
    expect(request?.user).toContain("- luxury: Dark and slow.");
  });

  it("uses the English guide for en", async () => {
    const { model, requests } = modelReplying(answer({ ...goodCopy, slogan: "Light steps, every day" }));
    await write(model, "en");

    expect(requests[0]?.system).toContain("Language: English.");
    expect(requests[0]?.system).not.toContain("shqip");
  });
});
