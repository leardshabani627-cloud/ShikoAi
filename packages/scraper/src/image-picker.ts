import type { ImageSize } from "./image-size";

/** Measures one image's pixel size, or null when it can't. */
export type ImageMeasurer = (url: string) => Promise<ImageSize | null>;

export interface ImageSources {
  /** Photos the extraction named as photos of this product: product-only, best guess first. */
  extracted: readonly string[];
  /** The page's social preview image (often the main product photo, sometimes a banner). */
  ogImage?: string;
  /** Every image on the page. */
  pageImages: readonly string[];
  /** The page URL, to resolve relative image URLs. */
  pageUrl: string;
}

interface Candidate {
  url: string;
  productOnly: boolean;
  size: ImageSize | null;
}

/** Names of images that are never the product photo. */
const NOT_A_PRODUCT_PHOTO =
  /logo|icon|sprite|favicon|placeholder|banner|badge|payment|flag|avatar|rating|stars?[-_.]|spinner|loader|pixel|tracking|1x1/i;
const MAX_CANDIDATES = 15;
const MIN_SIDE_PX = 200;

/**
 * Orders a page's images best first: photos the extraction named as this product's come before
 * other images (product-only if possible), and within each group the largest comes first.
 * Logos, icons, SVGs, tiny images and very long strips are dropped. Returns at most `max` URLs.
 */
export async function pickProductImages(sources: ImageSources, measure: ImageMeasurer, max = 6): Promise<string[]> {
  const candidates = collectCandidates(sources);
  const measured = await Promise.all(
    candidates.map(async (candidate) => ({ ...candidate, size: await measure(candidate.url).catch(() => null) })),
  );
  return rankCandidates(measured).slice(0, max).map((candidate) => candidate.url);
}

export function collectCandidates(sources: ImageSources): Omit<Candidate, "size">[] {
  const seen = new Set<string>();
  const ordered = [
    ...sources.extracted.map((url) => ({ url, productOnly: true })),
    ...(sources.ogImage ? [{ url: sources.ogImage, productOnly: false }] : []),
    ...sources.pageImages.map((url) => ({ url, productOnly: false })),
  ];

  return ordered.flatMap((candidate) => {
    const url = absoluteHttpUrl(candidate.url, sources.pageUrl);
    if (!url || seen.has(url) || NOT_A_PRODUCT_PHOTO.test(url) || /\.svg(\?|$)/i.test(url)) return [];
    seen.add(url);
    return [{ url, productOnly: candidate.productOnly }];
  }).slice(0, MAX_CANDIDATES);
}

/** Product-only first, then the largest. Images of unknown size stay in, after the measured ones. */
export function rankCandidates(candidates: readonly Candidate[]): Candidate[] {
  const usable = candidates.filter((candidate) => isUsableSize(candidate.size));
  return [...usable].sort((a, b) => {
    if (a.productOnly !== b.productOnly) return a.productOnly ? -1 : 1;
    return area(b.size) - area(a.size);
  });
}

function isUsableSize(size: ImageSize | null): boolean {
  if (!size) return true;
  const aspect = size.width / size.height;
  return Math.min(size.width, size.height) >= MIN_SIDE_PX && aspect >= 0.4 && aspect <= 2.5;
}

function area(size: ImageSize | null): number {
  return size ? size.width * size.height : 0;
}

function absoluteHttpUrl(raw: string, base: string): string | null {
  try {
    const url = new URL(raw.trim(), base);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}
