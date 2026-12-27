import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const banner = fs.readFileSync("app/components/SixRedLeafTopBanner.tsx", "utf8");
const bannerConfig = fs.readFileSync("app/components/useSixRedLeafBannerConfig.ts", "utf8");
const bannerCss = fs.readFileSync("app/components/SixRedLeafTopBanner.module.css", "utf8");
const navbar = fs.readFileSync("app/components/Navbar.tsx", "utf8");
const delivery = fs.readFileSync("app/delivery/DeliveryCatalog.tsx", "utf8");
const layout = fs.readFileSync("app/layout.tsx", "utf8");
const tvPage = fs.readFileSync("app/tv/page.tsx", "utf8");
const tv2Page = fs.readFileSync("app/tv2/page.tsx", "utf8");
const sitemap = fs.readFileSync("app/sitemap.ts", "utf8");

test("SixRedLeaf banner is a client component that hides on TV boards", () => {
  assert.match(banner, /^"use client";/m);
  assert.match(banner, /usePathname/);
  assert.match(banner, /pathname === "\/tv"/);
  assert.match(banner, /pathname === "\/tv2"/);
  assert.match(banner, /pathname\.startsWith\("\/tv\/"\)/);
  assert.match(banner, /pathname\.startsWith\("\/tv2\/"\)/);
  assert.match(banner, /return null/);
});

test("SixRedLeaf banner uses sponsored delivery assets, link, and dimensions", () => {
  assert.match(banner, /\/images\/sixredleaf-delivery-desktop\.webp/);
  assert.match(banner, /\/images\/sixredleaf-delivery-mobile\.webp/);
  assert.match(banner, /useSixRedLeafBannerConfig/);
  assert.match(banner, /href=\{srl\.href\}/);
  assert.match(banner, /!srl\.visible/);
  assert.match(bannerConfig, /https:\/\/sixredleaf\.com\/delivery/);
  assert.match(bannerConfig, /SRL_STORE_IDS: string\[] = \["QL", "QLC01", "queen-lansdowne"\]/);
  assert.match(banner, /target="_blank"/);
  assert.match(banner, /rel="sponsored noopener noreferrer"/);
  assert.match(banner, /aria-label=\{LINK_LABEL\}/);
  assert.match(banner, /SixRedLeaf Smoke Shop - Native Smoke Delivery \(Sponsored\)/);
  assert.match(banner, /Native cigarette carton delivery Toronto - Six Red Leaf \(Sponsored\)/);
  assert.match(banner, /width=\{1440\}/);
  assert.match(banner, /height=\{480\}/);
  assert.match(banner, /width=\{800\}/);
  assert.match(banner, /height=\{800\}/);
  assert.match(bannerCss, /max-width:\s*1200px/);
  assert.match(bannerCss, /border-radius:\s*12px/);
  assert.match(bannerCss, /overflow:\s*hidden/);
  assert.match(bannerCss, /@media \(min-width:\s*768px\)/);
  assert.equal(fs.existsSync("public/images/sixredleaf-delivery-desktop.webp"), true);
  assert.equal(fs.existsSync("public/images/sixredleaf-delivery-mobile.webp"), true);
});

test("banner sits below the store nav and is absent from TV pages and the root header", () => {
  assert.ok(navbar.indexOf('id="main-nav"') < navbar.indexOf("<SixRedLeafTopBanner />"));
  assert.ok(navbar.indexOf("</nav>") < navbar.indexOf("<SixRedLeafTopBanner />"));
  assert.ok(delivery.indexOf("</header>") < delivery.indexOf("<SixRedLeafTopBanner />"));
  assert.doesNotMatch(layout, /SixRedLeafTopBanner/);
  assert.doesNotMatch(tvPage, /SixRedLeafTopBanner/);
  assert.doesNotMatch(tv2Page, /SixRedLeafTopBanner/);
  assert.doesNotMatch(sitemap, /sixredleaf/i);
});
