import type { SceneDataInput } from "@shikoai/core";

/** A product to try a style with. Images are drawn stand-ins in ./images, not real products. */
export interface SampleProduct {
  /** Kebab-case id, also the output file name. */
  id: string;
  styleId: string;
  /** What it exercises in the template. */
  covers: string;
  data: SceneDataInput;
}

const image = (fileName: string) => new URL(`./images/${fileName}`, import.meta.url).href;

/**
 * Three products that differ where templates break: name length, currency format,
 * brand colour lightness, with and without a logo. Image URLs are file: URLs, so rendering
 * them needs `allowLocalFiles`.
 */
export const SAMPLE_PRODUCTS: readonly SampleProduct[] = [
  {
    id: "aurora-glow-serum",
    styleId: "clean",
    covers: "short name, EUR (29,90 €), dark brand colour, no logo",
    data: {
      name: "Aurora Glow Serum",
      price: 29.9,
      currency: "EUR",
      imageUrl: image("aurora-glow-serum.svg"),
      slogan: "Glow that lasts all day.",
      brandColor: "#E4572E",
    },
  },
  {
    id: "nordlys-headphones",
    styleId: "clean",
    covers: "very long name (shrinks, wraps, shortens), USD ($149.00), '&' in the slogan, logo",
    data: {
      name: "Nordlys Wireless Noise-Cancelling Over-Ear Headphones with 40-Hour Battery Life and Fast Charging",
      price: 149,
      currency: "USD",
      imageUrl: image("nordlys-headphones.svg"),
      slogan: "Silence the city & keep the music.",
      brandColor: "#2B4BD8",
      logoUrl: image("nordlys-logo.svg"),
    },
  },
  {
    id: "caj-mali",
    styleId: "clean",
    covers: "Albanian text (ç, ë), ALL (650 Lekë), light brand colour (dark text on the badge)",
    data: {
      name: "Çaj Mali Organik nga Alpet Shqiptare, 100 g",
      price: 650,
      currency: "ALL",
      imageUrl: image("caj-mali.svg"),
      slogan: "Shija e malit, në çdo filxhan.",
      brandColor: "#A7C957",
    },
  },
];
