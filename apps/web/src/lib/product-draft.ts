// The product as the user edits it: text fields as typed, turned back into a Product to send.
import { isSupportedCurrency, ProductSchema, type Product } from "@shikoai/core";

export interface ProductDraft {
  url: string;
  name: string;
  /** As typed, e.g. "19,99". */
  price: string;
  currency: string;
  /** The shop's photos, best first; `photo` is the one the video shows. */
  photos: string[];
  photo: string;
  description: string;
}

export type DraftField = "name" | "price" | "photo";

export function draftFrom(product: Product): ProductDraft {
  const [photo = ""] = product.images;
  const price = Number.isInteger(product.price) ? String(product.price) : product.price.toFixed(2);
  return { url: product.url, name: product.name, price, currency: product.currency, photos: product.images, photo, description: product.description };
}

/** "19,99", "19.99", "1.299,00" and "1,299.00" all read as numbers; anything else is NaN. */
export function priceFrom(typed: string): number {
  const text = typed.replace(/\s/g, ""); // \s also matches the no-break space
  if (!/^\d[\d.,]*$/.test(text)) return Number.NaN;
  const decimalMark = Math.max(text.lastIndexOf(","), text.lastIndexOf("."));
  const hasDecimals = decimalMark > 0 && text.length - decimalMark - 1 <= 2;
  if (!hasDecimals) return Number(text.replace(/[.,]/g, ""));
  const whole = text.slice(0, decimalMark).replace(/[.,]/g, "");
  return Number(`${whole}.${text.slice(decimalMark + 1)}`);
}

/** The edited product, or the fields that need fixing. The chosen photo goes first. */
export function productFrom(draft: ProductDraft): { ok: true; product: Product } | { ok: false; fields: DraftField[] } {
  const images = [draft.photo, ...draft.photos.filter((photo) => photo !== draft.photo)];
  const parsed = ProductSchema.safeParse({
    url: draft.url,
    name: draft.name,
    price: priceFrom(draft.price),
    currency: draft.currency,
    images,
    description: draft.description,
  });
  if (parsed.success) return { ok: true, product: parsed.data };

  const fields = new Set<DraftField>();
  for (const issue of parsed.error.issues) {
    const [key] = issue.path;
    if (key === "name") fields.add("name");
    if (key === "price" || key === "currency") fields.add("price");
    if (key === "images") fields.add("photo");
  }
  return { ok: false, fields: [...fields] };
}

/** Currencies offered in the picker: the product's own, then common ones this runtime can format. */
export function currencyChoices(current: string): string[] {
  const common = ["EUR", "ALL", "USD", "GBP", "CHF", "MKD", "RSD", "TRY", "PLN", "SEK", "NOK", "DKK", "CZK", "HUF"];
  return [...new Set([current, ...common])].filter((code) => /^[A-Z]{3}$/.test(code) && isSupportedCurrency(code));
}
