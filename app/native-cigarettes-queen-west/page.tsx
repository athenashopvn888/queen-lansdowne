import CigaretteSeasonalNotice from "../components/CigaretteSeasonalNotice";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCigaretteSnapshot, toPublicCigaretteState } from "../lib/cigaretteFeed";
import Link from "next/link";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import SafeImage from "../components/SafeImage";
import { StoreMeshNav } from "../components/StoreMeshNav";
import { JsonLd } from "../lib/jsonLd";
import { getLiveMenu } from "../lib/liveMenu";
import { isRealCigaretteItem } from "../lib/cigMarkers";
import { getItemPriceDisplay } from "../lib/itemPricing";
import type { ItemProduct } from "../lib/products";
import {
  STORE_ORIGIN,
  CIGARETTES_LP_PATH,
  CIGARETTES_LP_FAQS,
  faqPageJsonLd,
  gbpLocation,
} from "../lib/gbp-location";
import styles from "../visit/visit.module.css";
import gridStyles from "./page.module.css";

const PAGE_URL = `${STORE_ORIGIN}${CIGARETTES_LP_PATH}`;

export const metadata: Metadata = {
  title: { absolute: "Native Cigarettes Queen West | Queen Lansdowne Cannabis" },
  description:
    "Native cigarettes at Queen Lansdowne Cannabis, 1472 Queen St W on Queen West at the Parkdale edge. Check the current cigarette category for brand, unit, and posted price. Adults 19+.",
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: "Native Cigarettes Queen West | Queen Lansdowne Cannabis",
    description:
      "Retail cigarette category at 1472 Queen St W. Compare pack or carton listings on the current menu. Walk-in open 24 hours daily.",
    url: PAGE_URL,
  },
};

export const dynamic = "force-dynamic";

function isCigaretteCategory(category: string | undefined) {
  const key = String(category || "").trim().toUpperCase();
  return key === "CIGARETTE" || key === "CIGARETTES";
}

async function loadLiveCigaretteCards(): Promise<ItemProduct[]> {
  try {
    const { items } = await getLiveMenu();
    return items.filter(
      (item) => isCigaretteCategory(item.category) && isRealCigaretteItem(item) && Boolean(item.slug),
    );
  } catch {
    return [];
  }
}

function breadcrumbJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${PAGE_URL}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: STORE_ORIGIN },
      { "@type": "ListItem", position: 2, name: "Native Cigarettes Queen West", item: PAGE_URL },
    ],
  };
}

export default async function NativeCigarettesQueenWestPage() {
  if (!toPublicCigaretteState(await getCigaretteSnapshot()).web) redirect("/items/vapes");
  const cigarettes = await loadLiveCigaretteCards();
  return (
    <>
      <JsonLd data={faqPageJsonLd(CIGARETTES_LP_FAQS, PAGE_URL)} />
      <JsonLd data={breadcrumbJsonLd()} />
      <main className={styles.main}>
        <Navbar />
        <CigaretteSeasonalNotice sticky />
        <article className={`${styles.content} ${gridStyles.wide}`}>
          <p className={styles.kicker}>Queen West · Retail cigarettes · Adults 19+</p>
          <h1 className={styles.pageTitle}>Native cigarettes at Queen Lansdowne Cannabis on Queen West</h1>
          <p className={styles.lede}>
            Queen Lansdowne Cannabis sells Native cigarettes at the walk-in shop on Queen Street
            West at 1472, on the Parkdale edge near Lansdowne. This page is the neighbourhood
            owner for that category. The current listed brands, pack or carton units, and posted
            prices live on the cigarette menu. The homepage remains the name, address, phone,
            hours, and map hub.
          </p>

          <section className={styles.nap} aria-labelledby="cigarettes-nap-title">
            <h2 id="cigarettes-nap-title" className={styles.sectionTitle}>Same NAP as the homepage hub</h2>
            <dl className={styles.napList}>
              <div>
                <dt>Store</dt>
                <dd>{gbpLocation.storeName}</dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>{gbpLocation.address}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>
                  <a href={`tel:${gbpLocation.phoneIntl}`}>{gbpLocation.phone}</a>
                </dd>
              </div>
              <div>
                <dt>Hours</dt>
                <dd>{gbpLocation.hoursLabel}</dd>
              </div>
            </dl>
            <div className={styles.actions}>
              <Link className={styles.primary} href="/items/cigarettes">
                Open the cigarette category
              </Link>
              <Link className={styles.secondary} href="/visit">
                Queen West visit guide
              </Link>
              <Link className={styles.secondary} href="/">
                Homepage visit hub
              </Link>
            </div>
          </section>

          <section aria-labelledby="cigarettes-live-grid-title">
            <h2 id="cigarettes-live-grid-title" className={styles.sectionTitle}>
              Current cigarette packs and cartons on the live menu
            </h2>
            <p>
              These cards come from the same live menu loader as the cigarette category and the
              store TV feed. Names and posted prices can change. Open a card for the item page,
              or use the full cigarette category if a listing is missing.
            </p>
            {cigarettes.length > 0 ? (
              <div className={gridStyles.grid}>
                {cigarettes.map((item) => {
                  const price = getItemPriceDisplay(item.price, item.sku);
                  return (
                    <Link
                      key={item.sku || item.slug}
                      href={`/item/${item.slug}`}
                      className={gridStyles.card}
                    >
                      <div className={gridStyles.cardMedia}>
                        {item.image ? (
                          <SafeImage
                            src={item.image}
                            alt={item.name}
                            loading="lazy"
                            className={gridStyles.cardImg}
                          />
                        ) : (
                          <div className={gridStyles.cardPlaceholder}>{item.name[0]}</div>
                        )}
                      </div>
                      <div className={gridStyles.cardBody}>
                        <h3 className={gridStyles.cardName}>{item.name}</h3>
                        <p className={gridStyles.cardPrice}>
                          {price.display || "Ask staff for the current price"}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className={gridStyles.fallback}>
                The live cigarette feed is empty or gated right now. Open the{" "}
                <Link href="/items/cigarettes">cigarette category</Link> for the current listed
                selection, or call{" "}
                <a href={`tel:${gbpLocation.phoneIntl}`}>{gbpLocation.phone}</a>.
              </p>
            )}
          </section>

          <section>
            <h2 className={styles.sectionTitle}>Packs and cartons only · Queen West visit and delivery</h2>
            <p>
              Queen Lansdowne Cannabis sells cigarettes as packs and cartons only. Loose
              cigarettes and single cigarettes are not sold. Adults 19+ must show valid
              government-issued photo ID.
            </p>
            <p>
              Walk in at {gbpLocation.address}, on Queen West at the Lansdowne / Parkdale edge.
              The Queen Street door is open 24 hours daily, including overnight. Call{" "}
              <a href={`tel:${gbpLocation.phoneIntl}`}>{gbpLocation.phone}</a>.
            </p>
            <p>
              Delivery ordering from this store runs daily from 10:00 a.m. to 10:00 p.m. The
              dispatcher confirms whether your address is eligible. Walk-in hours and delivery
              hours stay separate. Start from the{" "}
              <Link href="/weed-delivery-toronto">delivery menu</Link> or the{" "}
              <Link href="/cannabis-delivery-queen-west">Queen West delivery guide</Link>, or
              walk in for the current pack and carton shelf.
            </p>
          </section>

          <section>
            <h2 className={styles.sectionTitle}>How to read the Queen West cigarette listings</h2>
            <p>
              Use the cigarette category as a current snapshot. Compare brand, variety, pack or
              carton unit, quantity, and the posted price on the same line. A carton is a
              different sales unit from a pack — do not compare a pack price with a carton price
              as if they were the same item.
            </p>
            <p>
              This page does not name a locked-in brand list or invent a price. If one brand or
              unit matters, check{" "}
              <Link href="/items/cigarettes">/items/cigarettes</Link> or call{" "}
              <a href={`tel:${gbpLocation.phoneIntl}`}>{gbpLocation.phone}</a> before you leave.
              Listings can change.
            </p>
          </section>

          <section>
            <h2 className={styles.sectionTitle}>Walk in on the Lansdowne corridor</h2>
            <p>
              Adults 19+ show government-issued photo ID at the Queen Street door. The shop is
              open 24 hours daily, including overnight. There is no appointment desk. Staff can
              help you read the current cigarette shelf the same way they help with flower, vapes,
              and other in-store categories.
            </p>
            <p>
              Arrival notes — 501 Queen at Lansdowne, 301 Queen Blue Night overnight, curb
              parking, and the south-side entrance — live on the{" "}
              <Link href="/visit">visit guide</Link>. Open-now questions live on the{" "}
              <Link href="/24-hour-queen-west-dispensary">24-hour Queen West dispensary</Link>{" "}
              page. Storefront / weed-store questions live on the{" "}
              <Link href="/weed-dispensary-queen-west">Queen West weed dispensary</Link> page.
              Nicotine vapes are a separate category.
            </p>
          </section>

          <StoreMeshNav currentPath={CIGARETTES_LP_PATH} />

          <section>
            <h2 className={styles.sectionTitle}>Queen West cigarette questions</h2>
            {CIGARETTES_LP_FAQS.map((faq) => (
              <details key={faq.q} className={styles.faqItem}>
                <summary className={styles.faqQuestion}>{faq.q}</summary>
                <p className={styles.faqAnswer}>{faq.a}</p>
              </details>
            ))}
          </section>
        </article>
        <Footer />
      </main>
    </>
  );
}
