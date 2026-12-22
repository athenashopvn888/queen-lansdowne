import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { RESOURCE_PAGES, RESOURCE_PATHS, SITE_URL } from "../app/resources/resourceData.ts";
import {
  HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_DESCRIPTION,
  HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_H1,
  HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_ROUTE,
} from "../app/resources/howToGetAStuckBowlOutOfABong.ts";

const CANONICAL = `${SITE_URL}${HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_ROUTE}`;
const BODY_LINKS = ["/resources/what-is-a-bowl-piece", "/resources/how-to-pack-a-bowl"];

test("stuck bowl in a bong is an added resource article", () => {
  assert.equal(RESOURCE_PATHS.filter((route) => route === HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_ROUTE).length, 1);
  const page = RESOURCE_PAGES.find((candidate) => candidate.route === HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_ROUTE);
  assert.ok(page);
  assert.equal(page.kind, "article");
  assert.equal(page.h1, HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_H1);
  assert.equal(page.seoTitle, HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_H1);
  assert.equal(page.h1, "Bowl Stuck in Bong? How to Free It Without Snapping Your Glass");
  assert.equal(page.datePublished, "2026-12-22");
  assert.equal(page.dateModified, "2026-12-22");
  assert.equal(page.author.name, "Queen Lansdowne Cannabis");
  assert.equal(page.author.type, "Organization");
  assert.equal(page.commercialLinks.length, 0);
  assert.equal(page.cards.length, 0);
  assert.equal(page.faqs, undefined);
  assert.match(page.body, /^Last checked: 2026-12-16\n/);
  assert.equal(page.body.startsWith("# "), false);
  assert.match(page.body, /## How do you get a stuck bowl out of a bong\?/);
  assert.match(page.body, /### What not to do/);
  assert.match(page.body, /\| Heat the joint with a lighter \| Fast, uneven heat is how glass cracks \|/);
  assert.deepEqual(
    [...page.body.matchAll(/\]\((\/[^)\s]+)\)/g)].map((match) => match[1]),
    BODY_LINKS,
  );
  assert.equal(/https?:\/\//.test(page.body), false);
  assert.equal(`${page.body}\n${page.metaDescription}\n${page.h1}\n${page.seoTitle}`.includes("3.5"), false);
  assert.equal(/\b(?:price|prices|deal|deals|coupon|promo|hours|delivery|phone)\b/i.test(page.metaDescription), false);
  assert.equal(/Farmers Link/i.test(`${page.body}\n${page.metaDescription}\n${page.h1}`), false);
  assert.equal(page.metaDescription, HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_DESCRIPTION);
  assert.ok(page.metaDescription.length > 0 && page.metaDescription.length <= 155, page.metaDescription);
  assert.equal(page.metaDescription.endsWith("."), true);
  assert.equal(CANONICAL, "https://www.queenlansdownecannabis.ca/resources/how-to-get-a-stuck-bowl-out-of-a-bong");

  const home = RESOURCE_PAGES.find((candidate) => candidate.route === "/resources");
  assert.equal(home?.childRoutes.at(-1), "/resources/trichomes-frost-explained");
  assert.equal(home?.cards.at(-1)?.href, "/resources/trichomes-frost-explained");
  assert.equal(home?.childRoutes.includes(HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_ROUTE), false);
});

test("sitemap source publishes the new article and the route is not redirected", () => {
  const sitemap = readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8");
  assert.match(sitemap, /RESOURCE_PATHS/);
  assert.match(sitemap, /resourcePages/);
  assert.equal(RESOURCE_PATHS.includes(HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_ROUTE), true);

  const redirects = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  assert.match(redirects, /source: "\/resources\/flower-guides"/);
  assert.equal(redirects.includes("how-to-get-a-stuck-bowl-out-of-a-bong"), false);
  assert.equal(/source:\s*"\/resources(?:\/:\w+\*)?"/.test(redirects), false);

  const view = readFileSync(new URL("../app/resources/ResourceView.tsx", import.meta.url), "utf8");
  const routePage = readFileSync(new URL("../app/resources/[...slug]/page.tsx", import.meta.url), "utf8");
  assert.match(view, /HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_ROUTE/);
  assert.match(routePage, /HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_ROUTE/);
  assert.match(routePage, /index: true/);
  assert.match(routePage, /follow: true/);
  assert.match(view, /"@type": "Article"/);
  assert.match(view, /headline: page\.h1/);
  assert.match(view, /datePublished: page\.datePublished/);
  assert.match(view, /dateModified: page\.dateModified/);
  assert.match(view, /mainEntityOfPage: canonical/);
});
