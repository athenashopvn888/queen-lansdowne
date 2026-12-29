"use client";

import SodDeliveryScript from "next/script";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import menu from "./delivery-menu.json";
import ProductDetailsDrawer from "./ProductDetailsDrawer";
import SixRedLeafTopBanner from "../components/SixRedLeafTopBanner";
import { loadDeliveryCatalog, rememberDeliveryCatalog, type DeliveryCatalogProduct, type ResolvedDeliveryMenu } from "../lib/deliveryCatalog";
import { deliveryTierRanges, tierRangeText } from "../lib/tierPriceRanges";

type Option = { key: string; label: string; price: number };
type Offer = { kind: "prime_time" | "multi_ounce"; title?: string; quantity?: number; price?: number; weight?: string; bonus?: string; perUnitPrice?: number; totalPrice?: number; label: string };
type Tier = "SHREDS" | "Budget" | "BC Premium" | "CRAFTS" | "Exotics";
type Product = { publicProductId: string; name: string; tier: Tier; category: string; strain: string; thc: string; effects: string[]; description: string | null; images: string[]; priceOptions: Option[]; offers?: Offer[] };
type TierFilter = "ALL" | Tier;
const bundledProducts = menu.products as Product[];
const catalogUrl = "https://milestone-1-demo.vercel.app/api/catalog?store=QLC";
const shippedMenu = { products: bundledProducts as unknown as DeliveryCatalogProduct[], importedAt: "" };

function menuProducts(products: DeliveryCatalogProduct[]): Product[] {
  return products as unknown as Product[];
}
const tierFilters: TierFilter[] = ["ALL", "Exotics", "CRAFTS", "BC Premium", "Budget", "SHREDS"];
const tierDisplayOrder: Tier[] = ["Exotics", "CRAFTS", "BC Premium", "Budget", "SHREDS"];

function strain(product: Product) {
  const value = product.category.toUpperCase();
  if (value.includes("INDICA") && !value.includes("HYBRID")) return "INDICA";
  if (value.includes("SATIVA") && !value.includes("HYBRID")) return "SATIVA";
  return "HYBRID";
}

function tier(product: Product): Tier { return product.tier; }

function normalEntryPrice(product: Product) {
  const prices = product.priceOptions.map((option) => option.price);
  return prices.length ? Math.min(...prices) : Number.POSITIVE_INFINITY;
}

function formatCurrency(value: number) {
  if (!Number.isFinite(value)) return "$0";
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return `$${rounded.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1")}`;
}

function get28gBundleEachDisplayPrice(quantity: number, total: number, perUnitPrice?: number) {
  if (quantity === 3 && total === 95) return 33;
  const supplied = Number(perUnitPrice);
  return Number.isFinite(supplied) && supplied > 0 ? supplied : total / quantity;
}

function compareProducts(a: Product, b: Product) {
  const tierA = tier(a);
  const tierB = tier(b);
  const tierDifference = (tierA ? tierDisplayOrder.indexOf(tierA) : tierDisplayOrder.length) - (tierB ? tierDisplayOrder.indexOf(tierB) : tierDisplayOrder.length);
  if (tierDifference !== 0) return tierDifference;
  const priceA = normalEntryPrice(a);
  const priceB = normalEntryPrice(b);
  if (priceA !== priceB) return priceA - priceB;
  return a.name.localeCompare(b.name, "en", { sensitivity: "base" });
}

function ProductPricing({ product }: { product: Product }) {
  const regular28 = product.priceOptions.find((option) => option.label === "28g");
  const compact = product.priceOptions.filter((option) => option.label !== "28g");
  const member = product.offers?.find((offer) => offer.kind === "prime_time");
  const eligible = ["Exotics", "CRAFTS", "BC Premium"].includes(tier(product) || "");
  const explicitLoyalty = Number(member?.price);
  const loyaltyPrice = Number.isFinite(explicitLoyalty) && explicitLoyalty > 0
    ? explicitLoyalty
    : eligible && regular28 ? regular28.price - 30 : null;
  const bundles = eligible && loyaltyPrice
    ? [
      { kind: "multi_ounce" as const, quantity: 2, perUnitPrice: loyaltyPrice, totalPrice: loyaltyPrice * 2, label: `2 × 28g at $${loyaltyPrice} each — $${loyaltyPrice * 2} total` },
      ...(product.offers?.filter((offer) => offer.kind === "multi_ounce" && Number(offer.quantity) !== 2) || [])
    ]
    : product.offers?.filter((offer) => offer.kind === "multi_ounce") || [];
  return (
    <div className="product-pricing">
      <strong className="price-scope-label">Delivery price</strong>
      {compact.length > 0 && <div className="compact-price-section"><div className="compact-price-grid">{compact.map((option) => <div key={option.key} className="compact-price"><span>{option.label}</span><strong>{formatCurrency(option.price)}</strong></div>)}</div></div>}
      {(regular28 || member || bundles.length > 0) && <div className="decision-prices">
        {loyaltyPrice !== null && <div className="decision-tile member-28"><span>MEMBER LOYALTY 28g</span><strong>{formatCurrency(loyaltyPrice)}</strong><small>Member price</small><p>{member?.bonus ? `${member.bonus} applies on a later order when eligible.` : "Coupon or add-on eligibility is confirmed separately."}</p></div>}
        {bundles.map((offer, index) => {
          const quantity = Number(offer.quantity);
          const total = Number(offer.totalPrice);
          const each = get28gBundleEachDisplayPrice(quantity, total, offer.perUnitPrice);
          return <div className="decision-tile bundle-decision" key={`${offer.kind}-${quantity}-${index}`}><span>{quantity} × 28g DEAL</span><div className="bundle-numbers"><strong>{formatCurrency(each)} <small>each</small></strong><b>{formatCurrency(total)} <small>total</small></b></div></div>;
        })}
        {regular28 && <div className="decision-tile standard-28"><span>STANDARD 28g</span><strong>{formatCurrency(regular28.price)}</strong><small>Regular price</small></div>}
      </div>}
    </div>
  );
}

export default function Catalog({ initialMenu }: { initialMenu: ResolvedDeliveryMenu }) {
  const [activeMenu, setActiveMenu] = useState<"flowers" | "more">("flowers");
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const moreProductsRef = useRef<HTMLDivElement>(null);
  const moreCategoriesRef = useRef<HTMLDivElement>(null);
  const [widgetReady, setWidgetReady] = useState(false);
  const showFlowers = activeMenu === "flowers";
  const [products, setProducts] = useState<Product[]>(() => menuProducts(initialMenu.products));
  const [activeTier, setActiveTier] = useState<TierFilter>("ALL");
  const [search, setSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const closeDetails = useCallback(() => setSelectedProduct(null), []);
  const scrollToMenu = useCallback(() => {
    requestAnimationFrame(() => {
      const menu = menuRef.current;
      if (!menu) return;
      menu.scrollIntoView({ block: "start", behavior: "instant" });
      const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 0;
      const offset = menu.getBoundingClientRect().top - headerBottom - 8;
      if (offset < 0) window.scrollBy({ top: offset, behavior: "instant" });
    });
  }, []);
  function selectMenu(next: typeof activeMenu) {
    setActiveMenu(next);
    scrollToMenu();
  }

  useEffect(() => {
    const host = moreProductsRef.current;
    const row = moreCategoriesRef.current;
    if (!widgetReady || !host || !row) return;

    let timer: number | undefined;
    let restore: (() => void) | undefined;
    const deadline = Date.now() + 15000;
    const scrollAfterFilter = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest("button")) scrollToMenu();
    };

    function placeCategories() {
      const filters = host?.shadowRoot?.querySelector<HTMLElement>(".nonflower-filters");
      const originalParent = filters?.parentNode;
      if (!filters || !originalParent) {
        if (Date.now() < deadline) timer = window.setTimeout(placeCategories, 100);
        return;
      }

      // Move the widget's own controls so category selection stays tied to its catalog.
      const originalNext = filters.nextSibling;
      const cigarettes = Array.from(filters.children).find((button) => button.textContent?.trim() === "Native Cigarettes Delivery");
      const cigaretteNext = cigarettes?.nextSibling ?? null;
      if (cigarettes) filters.firstElementChild?.after(cigarettes);
      filters.addEventListener("click", scrollAfterFilter);
      row?.appendChild(filters);

      restore = () => {
        filters.removeEventListener("click", scrollAfterFilter);
        if (cigarettes) filters.insertBefore(cigarettes, cigaretteNext);
        originalParent.insertBefore(filters, originalNext);
      };
    }

    placeCategories();
    return () => {
      window.clearTimeout(timer);
      restore?.();
    };
  }, [widgetReady, scrollToMenu]);

  useEffect(() => {
    const controller = new AbortController();
    if (initialMenu.source !== "snapshot") rememberDeliveryCatalog(initialMenu);
    loadDeliveryCatalog(catalogUrl, shippedMenu, controller.signal)
      .then((payload) => setProducts(menuProducts(payload.products)))
      .catch(() => {});
    return () => controller.abort();
  }, [initialMenu]);

  const filtered = useMemo(() => products.filter((product) => {
    if (activeTier !== "ALL" && tier(product) !== activeTier) return false;
    const needle = search.trim().toLowerCase();
    return !needle || `${product.name} ${product.category} ${product.strain}`.toLowerCase().includes(needle);
  }).sort(compareProducts), [activeTier, search, products]);
  const tierRanges = useMemo(() => deliveryTierRanges(products).map(({ tier, range }) => ({ tier, line: tierRangeText(range) })).filter((item): item is { tier: string; line: string } => Boolean(item.line)), [products]);

  return (
    <div className="qlc-original-shell">
      <header className="store-header qlc-store-header" ref={headerRef}>
        <div className="header-main">
          <Link className="brand-lockup" href="/" aria-label="Queen and Lansdowne Cannabis homepage"><span className="brand-mark">QLC</span><span><strong>Queen &amp; Lansdowne</strong><small>Delivery menu</small></span></Link>
          <nav className="desktop-nav"><a href="#menu">Shop</a><a href="#how-to-order">How to order</a></nav>
          <div className="header-actions"><a className="header-guide" href="#menu">Search</a></div>
        </div>
        <div className="category-strip qlc-category-strip qlc-menu-switcher" role="group" aria-label="Delivery menu">
          <button type="button" aria-pressed={showFlowers} aria-controls="qlc-flower-menu" onClick={() => selectMenu("flowers")}>Flowers</button>
          <button type="button" aria-pressed={!showFlowers} aria-controls="qlc-more-products" onClick={() => selectMenu("more")}>
            More Products <small>Native Cigarettes</small>
          </button>
        </div>
        <div className="category-strip qlc-category-strip qlc-flower-tiers" aria-label="Flower tier filters" hidden={!showFlowers}>
          {tierFilters.map((item) => <button className={activeTier === item ? "active" : ""} key={item} onClick={() => { setActiveTier(item); scrollToMenu(); }} type="button">{item === "ALL" ? "ALL" : `${item.toUpperCase()} WEED`}</button>)}
        </div>
        <div className="category-strip qlc-category-strip qlc-more-tiers" ref={moreCategoriesRef} hidden={showFlowers} />
      </header>
      <SixRedLeafTopBanner />

      <section className="qlc-terms-ribbon" aria-labelledby="qlc-terms"><div><p>QLC DELIVERY DETAILS</p><h2 id="qlc-terms"><span>$60 PRODUCT MINIMUM</span><span>$10 DELIVERY FEE</span><span>DELIVERY HOURS 10:00 a.m.–10:00 p.m.</span></h2></div><a href="#how-to-order">Read the ordering steps</a></section>

      <main className="delivery-page" id="top">
        <section className="delivery-seo-intro" aria-labelledby="delivery-seo-title">
          <p className="eyebrow">QUEEN LANSDOWNE CANNABIS</p>
          <h1 id="delivery-seo-title">Weed Delivery in Toronto</h1>
          <p>Browse Queen Lansdowne Cannabis Weed Delivery in Toronto, review the existing delivery menu, and use the established ordering options. The Queen West neighbourhood owner for delivery context is the cannabis delivery Queen West page. For broader store browsing beyond delivery, explore Weed Dispensary in Toronto.</p>
          <Link href="/cannabis-delivery-queen-west">Cannabis delivery from Queen West</Link>
          {" · "}
          <Link href="/weed-dispensary-queen-west">Weed dispensary Queen West</Link>
          {" · "}
          <Link href="/weed-dispensary-toronto">Explore Queen Lansdowne Weed in Toronto</Link>
        </section>
        <section className="store-hero qlc-editorial-hero">
          <Image src="/qlc-delivery-menu-banner.webp" alt="Queen and Lansdowne Cannabis delivery banner" width={1774} height={887} priority sizes="(max-width: 1500px) 100vw, 1444px" />
        </section>

        <p className="price-rule-notice delivery-price-rule"><strong>DELIVERY PRICES ONLY.</strong> Delivery orders are charged these prices, not in-store prices. <Link href="/faq#delivery-price-rule">See the FAQ</Link></p>
        {tierRanges.length > 0 ? <section className="tier-range-list" aria-label="Delivery prices per gram by flower tier"><h2>Delivery prices per gram</h2><ul>{tierRanges.map(({ tier, line }) => <li key={tier}><strong>{tier}</strong><span><b className="price-scope-label">Delivery price</b>{line}</span></li>)}</ul></section> : null}

        <section className="member-loyalty" aria-labelledby="member-loyalty-title">
          <div className="member-loyalty-heading">
            <p className="eyebrow">SAVE ON A LATER ORDER</p>
            <h2 id="member-loyalty-title">Member Loyalty Savings</h2>
            <p>Qualify with an eligible regular-price 28g purchase in BC Premium, Crafts, or Exotics, or with a selected 2 × 28g tier offer. Rewards and coupons apply to a later order—not the qualifying purchase.</p>
          </div>
          <ol className="member-loyalty-steps">
            <li><span>1</span><div><strong>Qualify</strong><p>Purchase an eligible regular-price ounce or selected two-ounce tier offer.</p></div></li>
            <li><span>2</span><div><strong>Return</strong><p>On your next visit, receive $30 off an eligible regular-price 28g item in the selected tier.</p></div></li>
            <li><span>3</span><div><strong>Use your coupon later</strong><p>A 3g Craft coupon requires a qualifying spend of $120 or more and is redeemed on your next order.</p></div></li>
            <li><span>4</span><div><strong>Keep access active</strong><p>Make a purchase of $50 or more within 14 days, or requalify with a full-price purchase.</p></div></li>
          </ol>
          <div className="member-loyalty-conditions">
            <strong>Important conditions</strong>
            <p>Complimentary items apply only to regular-price Craft or Exotic ounces—not BC Premium. Loyalty prices are firm and cannot be reduced with points. Loyalty-price orders do not include extra complimentary items. Dispatcher confirms current eligibility and any included item before checkout.</p>
          </div>
        </section>

        <div className="qlc-menu-anchor" id="menu" ref={menuRef}>
        <section className="menu-layout qlc-three-column-layout" id="qlc-flower-menu" hidden={!showFlowers}>
          <aside className="filter-rail qlc-filter-rail">
            <div className="filter-block"><div className="filter-head"><h2>Flower menu</h2><button type="button" onClick={() => { setActiveTier("ALL"); setSearch(""); }}>Reset</button></div><p className="filter-note">Use the tier bar above to browse from Exotics down to SHREDS.</p></div>
            <div className="filter-block"><h3>Current tier</h3><p className="filter-note"><strong>{activeTier === "ALL" ? "ALL FLOWER" : activeTier.toUpperCase()}</strong><br />{filtered.length} products in this view</p></div>
          </aside>

          <section className="menu-main qlc-menu-main">
            <div className="menu-tools"><div><p className="eyebrow">QLC FLOWER MENU</p><h2>Flowers</h2></div><label className="menu-search"><span>Search</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Product or category" /></label></div>
            <p className="result-summary">Showing {filtered.length} of {products.length} flower products.</p>
            <div className="product-grid qlc-list-grid">
              {filtered.map((product) => {
                const productTier = tier(product);
                return <article className="product-card qlc-horizontal-card" key={product.publicProductId}>
                  <button className="product-image-button" type="button" onClick={() => setSelectedProduct(product)} aria-label={`View details for ${product.name}`}>{product.images[0] ? <Image src={product.images[0]} alt={`${product.name} on the QLC delivery menu`} fill sizes="(max-width: 640px) 50vw, 104px" unoptimized /> : <span>No image</span>}</button>
                  <div className="product-body"><div className="product-badges">{productTier && <span className="badge">{productTier}</span>}<span className="badge secondary">{strain(product)}</span></div><h2 className="product-title"><button type="button" onClick={() => setSelectedProduct(product)}>{product.name}</button></h2><p className="product-meta">{product.category}</p><ProductPricing product={product} /><button className="view-details-button" type="button" onClick={() => setSelectedProduct(product)}>View details</button></div>
                </article>;
              })}
            </div>
          </section>

        </section>
        <div id="qlc-more-products" ref={moreProductsRef} hidden={showFlowers} data-sod-nonflower-menu="QLC" />
        </div>
        <section className="qlc-order-steps" id="how-to-order" tabIndex={-1} aria-labelledby="how-to-order-title">
          <p className="eyebrow">HOW TO ORDER</p>
          <h2 id="how-to-order-title">LIVE ORDER connects you with the QLC dispatcher.</h2>
          <ol>
            <li>Browse the delivery menu and note the product names and weights.</li>
            <li>Select LIVE ORDER at the bottom-right and send the dispatcher your choices.</li>
            <li>New customers complete private selfie-with-ID verification in Web Chat.</li>
            <li>The dispatcher confirms availability, delivery details, and next steps.</li>
          </ol>
        </section>
        <SodDeliveryScript src="https://milestone-1-demo.vercel.app/delivery-nonflower.js" strategy="afterInteractive" onReady={() => setWidgetReady(true)} />
      </main>
      <ProductDetailsDrawer product={selectedProduct} storeName="Queen & Lansdowne" onClose={closeDetails} pricing={selectedProduct ? <ProductPricing product={selectedProduct} /> : null} />
    </div>
  );
}
