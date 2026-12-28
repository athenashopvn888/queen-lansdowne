import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  CIGARETTES_LP_FAQS,
  CIGARETTES_LP_PATH,
  HOME_FAQS,
  VISIT_FAQS,
  HOURS_LP_FAQS,
  DELIVERY_LP_FAQS,
  VAPE_LP_FAQS,
  WEED_LP_FAQS,
  faqPageJsonLd,
} from "../app/lib/gbp-location.ts";

const read = (path: string) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("native cigarettes Queen West keeps URL, title, H1, and canonical", () => {
  const page = read("app/native-cigarettes-queen-west/page.tsx");
  assert.equal(CIGARETTES_LP_PATH, "/native-cigarettes-queen-west");
  assert.match(page, /Native Cigarettes Queen West \| Queen Lansdowne Cannabis/);
  assert.match(page, /Native cigarettes at Queen Lansdowne Cannabis on Queen West/);
  assert.match(page, /canonical: PAGE_URL/);
  assert.match(page, /if \(!toPublicCigaretteState\(await getCigaretteSnapshot\(\)\)\.web\) redirect\("\/items\/vapes"\)/);
});

test("native cigarettes Queen West loads live cigarette cards from getLiveMenu", () => {
  const page = read("app/native-cigarettes-queen-west/page.tsx");
  assert.match(page, /getLiveMenu/);
  assert.match(page, /CIGARETTE/);
  assert.match(page, /CIGARETTES/);
  assert.match(page, /\/item\/\$\{item\.slug\}/);
  assert.match(page, /href="\/items\/cigarettes"/);
  assert.match(page, /item\.image/);
  assert.match(page, /getItemPriceDisplay/);
});

test("native cigarettes Queen West states packs and cartons only with local visit details", () => {
  const page = read("app/native-cigarettes-queen-west/page.tsx");
  const loc = read("app/lib/gbp-location.ts");
  assert.match(page, /packs and cartons only/i);
  assert.match(page, /Loose/);
  assert.match(page, /single cigarettes are not sold/);
  assert.match(page, /19\+/);
  assert.match(page, /tel:\$\{gbpLocation\.phoneIntl\}/);
  assert.match(page, /10:00 a\.m\. to 10:00 p\.m\./);
  assert.match(loc, /1472 Queen St W, Toronto, ON M6K 1M4/);
  assert.match(loc, /Open 24 Hours Daily/);
  assert.doesNotMatch(page, /King West|Liberty Village|Dundas West/);
});

test("native cigarettes Queen West FAQs stay unique and cover the five local topics", () => {
  const page = read("app/native-cigarettes-queen-west/page.tsx");
  assert.ok(CIGARETTES_LP_FAQS.length >= 5);
  assert.match(page, /CIGARETTES_LP_FAQS\.map/);
  assert.match(page, /<details/);
  assert.match(page, /faqPageJsonLd\(CIGARETTES_LP_FAQS/);
  assert.match(page, /BreadcrumbList/);
  assert.match(page, /Native Cigarettes Queen West/);

  const siblingQuestions = new Set(
    [...HOME_FAQS, ...VISIT_FAQS, ...HOURS_LP_FAQS, ...DELIVERY_LP_FAQS, ...VAPE_LP_FAQS, ...WEED_LP_FAQS].map(
      (faq) => faq.q,
    ),
  );
  const corpus = CIGARETTES_LP_FAQS.map((faq) => `${faq.q} ${faq.a}`).join("\n");
  for (const faq of CIGARETTES_LP_FAQS) {
    assert.equal(siblingQuestions.has(faq.q), false, `duplicate FAQ: ${faq.q}`);
  }
  assert.match(corpus, /packs and cartons only/i);
  assert.match(corpus, /Loose cigarettes and single cigarettes are not sold/);
  assert.match(corpus, /1472 Queen St W/);
  assert.match(corpus, /24 hours daily/);
  assert.match(corpus, /live cigarette menu|current cigarette menu|cigarette category/i);
  assert.match(corpus, /19\+/);
  assert.match(corpus, /photo ID/);
  assert.match(corpus, /Delivery ordering/);
  assert.match(corpus, /Walk-in/);

  const json = faqPageJsonLd(CIGARETTES_LP_FAQS, `https://www.queenlansdownecannabis.ca${CIGARETTES_LP_PATH}`);
  assert.equal(json.mainEntity.length, CIGARETTES_LP_FAQS.length);
  assert.equal(json.mainEntity.at(-1)?.name, CIGARETTES_LP_FAQS.at(-1)?.q);
});

test("native cigarettes Queen West stays in sitemap, homepage, and footer", () => {
  const sitemap = read("app/sitemap.ts");
  const home = read("app/HomePage.tsx");
  const footer = read("app/components/Footer.tsx");
  assert.match(sitemap, /\$\{BASE\}\/native-cigarettes-queen-west/);
  assert.match(sitemap, /priority: 0\.9/);
  assert.match(home, /href="\/native-cigarettes-queen-west"|href: "\/native-cigarettes-queen-west"/);
  assert.match(footer, /href="\/native-cigarettes-queen-west"/);
});
