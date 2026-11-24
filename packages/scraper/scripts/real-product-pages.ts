/**
 * Five real product pages on five different shop platforms, for trying the scraper end to end.
 * Picked 2026-11-24; products and prices change, so a failure may mean the page moved.
 *
 * Etsy stays in on purpose: it turns Firecrawl away even through its stealth proxy, so it checks
 * that a blocked shop comes back as a typed BLOCKED error. Helly Hansen (Magento) was dropped for
 * the same reason and replaced with another Magento store; Allbirds' original Tree Runners URL now
 * redirects to a category page and was replaced with a live product.
 */
export const REAL_PRODUCT_PAGES: readonly { platform: string; url: string }[] = [
  { platform: "Shopify (Allbirds)", url: "https://www.allbirds.com/products/mens-tree-runner-nz-rugged-beige" },
  {
    platform: "WooCommerce (.strandberg* Guitars)",
    url: "https://strandbergguitars.com/en-US/product/boden-standard-n26t-electric-fuchsia-metallic",
  },
  { platform: "Magento / Adobe Commerce (Webkul store)", url: "https://store.webkul.com/Prestashop-Product-Combinations-Table-View.html" },
  { platform: "Etsy (marketplace, expected BLOCKED)", url: "https://www.etsy.com/listing/1055780345" },
  { platform: "Kaufland.de (marketplace)", url: "https://www.kaufland.de/product/149959951/" },
];
