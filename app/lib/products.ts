/* -- Product & Item Types -- */
export interface FlowerProduct {
  sku: string;
  name: string;
  slug: string;
  tier: string;
  type: "indica" | "sativa" | "hybrid";
  isHot: boolean;
  isSale: boolean;
  thc: string;
  price3g: PricePoint | null;
  price5g: PricePoint | null;
  price14g: PricePoint | null;
  price28g: PricePoint | null;
  image: string;
}

export interface PricePoint {
  regular: number;
  sale: number | null;
}

export interface ItemProduct {
  sku: string;
  name: string;
  slug: string;
  category: string;
  type: string;
  thc: string;
  mg: string;
  price: string;
  image: string;
  promoImage: string | null;
}

/* ── Data imports (static fallback) ── */
import flowersJson from "./flowers.json";
import itemsJson from "./items.json";
import type { BoardDeal } from "./flowerDeals";
import { filterPublicItems } from "./showCigarettes";
import { getTvData } from "./fullPos";

export const allFlowers: FlowerProduct[] = flowersJson as FlowerProduct[];
export const allItems: ItemProduct[] = itemsJson as ItemProduct[];

/* ── Live stock fetch from Apps Script ── */
// Shared fleet menu feed (no Gmail on requests). Read ONLY from MENU_FEED_URL; the legacy
// APPS_SCRIPT_URL env is ignored on purpose (it pointed at old Gmail-per-request scripts).
const APPS_SCRIPT_URL =
  (process.env.MENU_FEED_URL || "").trim() ||
  "https://script.google.com/macros/s/AKfycbx09_sDal1eMVF1r-hUck4e7oq_XBHEWhGvA79JuhZNQ6P4CdhCas0xE3FfexWQ3hq4/exec";

/**
 * Fetch live stock-filtered products from Apps Script endpoint.
 * Used at build time (getStaticProps / generateStaticParams).
 * Falls back to static JSON if endpoint not configured.
 */
export async function fetchLiveProducts(): Promise<{
  flowers: FlowerProduct[];
  items: ItemProduct[];
  isLive: boolean;
  stockDate: string | null;
}> {
  try {
    const [flowerResult, itemResult] = await Promise.all([
      getTvData({ type: "flowers", appsScriptUrl: APPS_SCRIPT_URL, staticFlowers: allFlowers, staticItems: allItems }),
      getTvData({ type: "items", appsScriptUrl: APPS_SCRIPT_URL, staticFlowers: allFlowers, staticItems: allItems }),
    ]);
    return {
      flowers: flowerResult.body as unknown as FlowerProduct[],
      items: filterPublicItems(itemResult.body as unknown as ItemProduct[]),
      isLive: flowerResult.headers["x-tv-data-source"] === "full-pos",
      stockDate: flowerResult.headers["x-tv-data-as-of"] || null,
    };
  } catch (err) {
    console.warn("[products] Live fetch failed, using static data:", err);
    return { flowers: allFlowers, items: filterPublicItems(allItems), isLive: false, stockDate: null };
  }
}

export const TIER_CONFIG: Record<
  string,
  {
    name: string; slug: string; color: string; icon: string; tagline: string; banner: string;
    unitPrice: number; /* $/g */
    deal3g: BoardDeal | null;
    deal6g: BoardDeal | null;
  }
> = {
  EXOTIC: {
    name: "Exotic Weed",
    slug: "exotic-weed",
    color: "#f59e0b",
    icon: "\uD83D\uDD25",
    tagline: "Explore the current Exotic Weed flower menu",
    banner: "/banners/exotics_banner.webp",
    unitPrice: 20,
    deal3g: { label: "Buy 2g Get 1g FREE", total: "3G", price: 40, grams: 3, equals: "2g=3g" },
    deal6g: { label: "Buy 3g Get 3g FREE", total: "6G", price: 60, grams: 6, equals: "3g=6g" },
  },
  PREMIUM: {
    name: "Premium Weed",
    slug: "premium-weed",
    color: "#a78bfa",
    icon: "\uD83D\uDC8E",
    tagline: "Explore the current Premium Weed flower menu",
    banner: "/banners/premium_banner.webp",
    unitPrice: 15,
    deal3g: { label: "Buy 2g Get 1g FREE", total: "3G", price: 30, grams: 3, equals: "2g=3g" },
    deal6g: { label: "Buy 3g Get 3g FREE", total: "6G", price: 45, grams: 6, equals: "3g=6g" },
  },
  "AAA+": {
    name: "AAA+ Weed",
    slug: "aaa-weed",
    color: "#22d3ee",
    icon: "\u26A1",
    tagline: "Explore the current AAA+ Weed flower menu",
    banner: "/banners/aaa_plus_banner.webp",
    unitPrice: 10,
    deal3g: { label: "Buy 2g Get 1g FREE", total: "3G", price: 20, grams: 3, equals: "2g=3g" },
    deal6g: { label: "Buy 3g Get 3g FREE", total: "6G", price: 30, grams: 6, equals: "3g=6g" },
  },
  AA: {
    name: "AA Weed",
    slug: "aa-weed",
    color: "#34d399",
    icon: "\u2726",
    tagline: "Explore the current AA Weed flower menu",
    banner: "/banners/aa_banner.webp",
    unitPrice: 4,
    deal3g: null,
    deal6g: null,
  },
  BUDGET: {
    name: "Budget Weed",
    slug: "budget-weed",
    color: "#94a3b8",
    icon: "\uD83D\uDCB0",
    tagline: "Shreds & value OZs \u00B7 From $40/oz",
    banner: "/banners/budget_banner.webp",
    unitPrice: 3,
    deal3g: { label: "$10 / 3g Special", total: "3G", price: 10, grams: 3 },
    deal6g: null,
  },
};

/* ── Item category config ── */
export interface CategoryInfo {
  name: string; slug: string; color: string; icon: string; banner?: string;
  seoTitle: string; seoIntro: string; seoDescription: string;
  faqs: { q: string; a: string }[];
}

export const CATEGORY_CONFIG: Record<string, CategoryInfo> = {
  EDIBLES: {
    banner: "/banners/edibles_prerolls_more_banner.webp",
    name: "Edibles", slug: "edibles", color: "#f97316", icon: "🍬",
    seoTitle: "Cannabis Edibles in Toronto | Queen Lansdowne Cannabis",
    seoIntro: "Browse cannabis edibles category information at Queen Lansdowne Cannabis in Toronto. Review edible-related menu details and confirm current store information before visiting.",
    seoDescription: "Queen Lansdowne Cannabis provides an edibles category page for adult shoppers reviewing edible-related menu information in Toronto. Use this page to review current menu details, then confirm store information before visiting Queen Lansdowne Cannabis at 1472 Queen St W in Toronto.",
    faqs: [
      { q: "What edible-related information can shoppers review?", a: "This category page helps adult shoppers review edible-related menu information when it is listed on the current menu." },
      { q: "Where can I find item details?", a: "Check the current menu and product package for item-specific details." },
      { q: "How should customers confirm current edible menu details?", a: "Review the current menu information on this page and confirm store details before visiting Queen Lansdowne Cannabis." },
    ],
  },
  "VAPE PENS": {
    banner: "/banners/01_Vape_Pens.webp",
    name: "Nicotine Vape", slug: "vapes", color: "#8b5cf6", icon: "💨",
    seoTitle: "Nicotine Vapes on Queen West | Queen Lansdowne Cannabis",
    seoIntro: "Browse the current nicotine vape category at Queen Lansdowne Cannabis, 1472 Queen St W on Queen West at the Parkdale edge.",
    seoDescription: "This is the current nicotine vape category for Queen Lansdowne Cannabis at 1472 Queen St W. Open individual listings for posted details. The Queen West neighbourhood page explains the storefront. THC or cannabis vapes are listed separately. Adults 19+. Nicotine is addictive. Listings can change.",
    faqs: [
      { q: "Is this the nicotine vape category or the THC vape category?", a: "This page is the nicotine vape category. THC or cannabis vapes are listed separately under the THC vape category." },
      { q: "Where is the Queen West nicotine vape guide?", a: "Use the nicotine vape Queen West page for neighbourhood context. This category remains the current listed selection. Nicotine is addictive." },
      { q: "Do these listings guarantee a price or flavour?", a: "No. Open the individual item page for posted details, then confirm in store at 1472 Queen St W. Adults 19+ only." },
    ],
  },
  "VAPE DISPOSABLE": {
    banner: "/banners/02_Vape_Disposable.webp",
    name: "THC Vape", slug: "vape-disposables", color: "#a78bfa", icon: "💨",
    seoTitle: "Disposable Vapes Toronto — THC Disposable Pens",
    seoIntro: "Browse the current disposable vape category at Queen Lansdowne Cannabis in Toronto.",
    seoDescription: "Compare disposable THC vape listings by format, size, and posted price at Queen Lansdowne Cannabis. Visit the current category before travelling for a specific item.",
    faqs: [
      { q: "How long does a disposable vape last?", a: "Most disposable THC vapes contain 0.5g-1g of distillate and last between 100-300 puffs depending on usage." },
      { q: "Are disposable vapes rechargeable?", a: "Most are designed for single use, but some models include a USB-C charging port to ensure you can use the full cartridge." },
    ],
  },
  CONCENTRATES: {
    banner: "/banners/03_Concentrates.webp",
    name: "Concentrates", slug: "concentrates", color: "#f59e0b", icon: "💎",
    seoTitle: "Cannabis Concentrates Toronto — Shatter, Wax, Hash & Live Resin",
    seoIntro: "Browse the current concentrates category at Queen Lansdowne Cannabis for shatter, wax, hash, live resin, diamonds, and related formats.",
    seoDescription: "Browse the current Queen Lansdowne Cannabis concentrates category for hash, kief, shatter, wax, live resin, THC diamonds, and related formats before visiting 1472 Queen St W.",
    faqs: [
      { q: "What concentrate formats may be listed?", a: "The category may include shatter, wax, budder, live resin, rosin, hash, kief, and THC diamonds. Check the current menu." },
      { q: "How are concentrate formats listed?", a: "Check the current category and product package for format-specific details." },
    ],
  },
  PREROLLS: {
    banner: "/banners/04_Pre_Rolls.webp", name: "Pre-Rolls", slug: "prerolls", color: "#22c55e", icon: "🚬",
    seoTitle: "Pre-Rolls Toronto — Ready-to-Smoke Cannabis Joints",
    seoIntro: "Pre-rolled cannabis joints at Queen Lansdowne Cannabis, Toronto. Singles, multi-packs, and infused pre-rolls — ready to light up.",
    seoDescription: "Skip the rolling and grab a pre-roll from Queen Lansdowne Cannabis in Toronto. We carry singles, multi-packs, and infused pre-rolls from premium flower. Whether you want a quick smoke or a party pack, our pre-roll selection has something for everyone. Visit us at 1472 Queen St W — we are open 24 hours daily.",
    faqs: [
      { q: "What pre-roll formats may be listed?", a: "The category may include singles, 3-packs, multi-packs, and infused pre-rolls. Check the current menu." },
      { q: "Are your pre-rolls made with quality flower?", a: "Yes! Our pre-rolls are filled with ground flower from our regular menu tiers — not shake or trim." },
    ],
  },
  "ADD ONS": {
    banner: "/banners/05_Accessories.webp",
    name: "Accessories", slug: "add-ons", color: "#34d399", icon: "➕",
    seoTitle: "Cannabis Accessories in Toronto | Queen Lansdowne Cannabis",
    seoIntro: "Browse accessories category information at Queen Lansdowne Cannabis in Toronto. Review accessory-related menu details and confirm current store information before visiting.",
    seoDescription: "Queen Lansdowne Cannabis provides an accessories category page for adult shoppers reviewing accessory-related menu information in Toronto. Use this page to review current menu details, then confirm store information before visiting Queen Lansdowne Cannabis at 1472 Queen St W in Toronto.",
    faqs: [
      { q: "What accessory-related information can shoppers review?", a: "This category page helps adult shoppers review accessory-related menu information when it is listed on the current menu." },
    ],
  },
  "MAGIC & OTHERS": {
    name: "Magic Stuff", slug: "magic", color: "#64748b", icon: "*",
    seoTitle: "Magic Stuff - Specialty Items",
    seoIntro: "Browse the current specialty-products category and compare the listing details shown for this location.",
    seoDescription: "Current specialty items are shown in their store category with product, package, and price details where provided. Check the current menu before visiting for one item.",
    faqs: [
      { q: "What specialty items are available?", a: "Selection changes. Check the current menu at this Queen West shop for the specialty items listed today." },
      { q: "Where can I check specialty items for this location?", a: "Use the current specialty-products category for Queen Lansdowne Cannabis before visiting for one item." },
    ],
  },
  CIGARETTES: {
    banner: "/banners/native-cigarette-offer-20260822.webp",
    name: "Cigarettes", slug: "cigarettes", color: "#78716c", icon: "🏷️",
    seoTitle: "Native Cigarettes on Queen West | Queen Lansdowne Cannabis",
    seoIntro: "Browse current Native cigarette listings at Queen Lansdowne Cannabis, 1472 Queen St W on Queen West at the Parkdale edge.",
    seoDescription: "This is the current cigarette category for Queen Lansdowne Cannabis at 1472 Queen St W. Compare brand, variety, pack or carton unit, and posted price. The Queen West neighbourhood page explains the storefront. This menu does not lock in a brand list or price. Adults 19+.",
    faqs: [
      { q: "How do I read the cigarette listings at this Queen West shop?", a: "Compare brand, variety, pack or carton unit, and the current posted price. Listings can change — use this category as information rather than a stock promise." },
      { q: "Is there a Queen West guide besides this cigarette menu?", a: "Yes. The Native cigarettes Queen West page explains the storefront. This category remains the current listed selection." },
      { q: "Who can buy cigarettes at 1472 Queen St W?", a: "Adults 19+ with government-issued photo ID. The walk-in shop is open 24 hours daily." },
    ],
  },
};

/* ── Helper functions ── */
export function getFlowersByTier(tier: string): FlowerProduct[] {
  return allFlowers.filter(
    (f) => f.tier.toUpperCase() === tier.toUpperCase()
  );
}

export function getFlowerBySlug(slug: string): FlowerProduct | undefined {
  return allFlowers.find((f) => f.slug === slug);
}

export function getItemsByCategory(category: string): ItemProduct[] {
  return allItems.filter(
    (i) => i.category.toUpperCase() === category.toUpperCase()
  );
}

export function getTierFromSlug(
  slug: string
): { key: string; config: (typeof TIER_CONFIG)[string] } | undefined {
  const entry = Object.entries(TIER_CONFIG).find(
    ([, v]) => v.slug === slug
  );
  if (!entry) return undefined;
  return { key: entry[0], config: entry[1] };
}

export function getCategoryFromSlug(
  slug: string
): { key: string; config: (typeof CATEGORY_CONFIG)[string] } | undefined {
  const entry = Object.entries(CATEGORY_CONFIG).find(
    ([, v]) => v.slug === slug
  );
  if (!entry) return undefined;
  return { key: entry[0], config: entry[1] };
}

export function getLowestPrice(flower: FlowerProduct): number | null {
  const prices = [flower.price3g, flower.price5g, flower.price14g, flower.price28g]
    .filter((p): p is PricePoint => p !== null)
    .map((p) => p.sale ?? p.regular);
  return prices.length ? Math.min(...prices) : null;
}

export function formatPrice(p: PricePoint | null): string {
  if (!p) return "—";
  if (p.sale !== null) return `$${p.sale}`;
  return `$${p.regular}`;
}
