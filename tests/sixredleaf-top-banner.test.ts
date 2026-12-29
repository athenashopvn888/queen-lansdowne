import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  HIDDEN_SRL_BANNER_CONFIG,
  parseSixRedLeafBannerConfig,
  SRL_STORE_IDS,
} from "../app/components/useSixRedLeafBannerConfig.ts";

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
  assert.match(bannerConfig, /useState<BannerConfig>\(HIDDEN_SRL_BANNER_CONFIG\)/);
  assert.match(bannerConfig, /visible:\s*false/);
  assert.match(bannerConfig, /record\.enabled !== true/);
  assert.doesNotMatch(bannerConfig, /visible:\s*true,\s*\n\s*href: DEFAULT_HREF/);
  assert.doesNotMatch(bannerConfig, /row\.enabled !== false/);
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

test("SixRedLeaf banner stays hidden until the central switch explicitly enables it", () => {
  assert.equal(HIDDEN_SRL_BANNER_CONFIG.visible, false);
  assert.deepEqual(SRL_STORE_IDS, ["QL", "QLC01", "queen-lansdowne"]);

  assert.equal(parseSixRedLeafBannerConfig(null).visible, false);
  assert.equal(parseSixRedLeafBannerConfig([]).visible, false);
  assert.equal(parseSixRedLeafBannerConfig([{ enabled: false }]).visible, false);
  assert.equal(parseSixRedLeafBannerConfig([{ enabled: "true" }]).visible, false);
  assert.equal(parseSixRedLeafBannerConfig([{}]).visible, false);
  assert.equal(
    parseSixRedLeafBannerConfig([{ enabled: true, disabled_stores: ["QLC01"] }]).visible,
    false,
  );

  const shown = parseSixRedLeafBannerConfig([
    {
      enabled: true,
      disabled_stores: ["OTHER"],
      href: " https://sixredleaf.com/custom ",
      desktop_image: " https://cdn.example/desktop.webp ",
      mobile_image: "https://cdn.example/mobile.webp",
    },
  ]);
  assert.equal(shown.visible, true);
  assert.equal(shown.href, "https://sixredleaf.com/custom");
  assert.equal(shown.desktopImage, "https://cdn.example/desktop.webp");
  assert.equal(shown.mobileImage, "https://cdn.example/mobile.webp");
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
