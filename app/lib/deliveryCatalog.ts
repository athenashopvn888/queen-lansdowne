export const DELIVERY_CATALOG_STORE_ID = "QLC";
export const DELIVERY_CATALOG_URL = "https://milestone-1-demo.vercel.app/api/catalog?store=QLC";

export type DeliveryCatalogProduct = {
  publicProductId: string;
  name: string;
  tier: string;
  category: string;
  strain: string;
  thc: string;
  effects: string[];
  description: string | null;
  images: string[];
  priceOptions: { key: string; label: string; price: number }[];
  offers?: unknown[];
};

export type DeliveryMenu = {
  products: DeliveryCatalogProduct[];
  importedAt: string;
};

export type DeliveryMenuSource = "live" | "saved" | "snapshot";

export type ResolvedDeliveryMenu = DeliveryMenu & { source: DeliveryMenuSource };

/**
 * A non-empty priced catalog for this store is the menu. Version and import
 * date are not store signals. A count floor of 50 rejected the live 49-product
 * catalog. A failed read keeps the last good menu in this process, then the
 * shipped snapshot.
 */
const memory = globalThis as typeof globalThis & { __qlcDeliveryLastGood?: DeliveryMenu };

export function resetDeliveryCatalogCache(): void {
  memory.__qlcDeliveryLastGood = undefined;
}

export function readDeliveryCatalogCache(): DeliveryMenu | null {
  const saved = memory.__qlcDeliveryLastGood;
  return saved && saved.products.length > 0 ? saved : null;
}

export function rememberDeliveryCatalog(menu: DeliveryMenu): void {
  if (menu.products.length === 0) return;
  memory.__qlcDeliveryLastGood = { products: menu.products, importedAt: menu.importedAt };
}

function withSource(menu: DeliveryMenu, source: DeliveryMenuSource): ResolvedDeliveryMenu {
  return { products: menu.products, importedAt: menu.importedAt, source };
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function validDeliveryProducts(raw: unknown): DeliveryCatalogProduct[] {
  if (!Array.isArray(raw)) return [];
  const products: DeliveryCatalogProduct[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const product = entry as Record<string, unknown>;
    if (typeof product.publicProductId !== "string" || product.publicProductId.length === 0) continue;
    if (typeof product.name !== "string" || product.name.trim().length === 0) continue;
    if (!Array.isArray(product.priceOptions) || product.priceOptions.length === 0) continue;
    const images = Array.isArray(product.images)
      ? product.images.filter((item): item is string => typeof item === "string")
      : [];
    const effects = Array.isArray(product.effects)
      ? product.effects.filter((item): item is string => typeof item === "string")
      : [];
    products.push({
      ...(product as DeliveryCatalogProduct),
      publicProductId: product.publicProductId,
      name: product.name,
      tier: text(product.tier),
      category: text(product.category),
      strain: text(product.strain),
      thc: text(product.thc),
      effects,
      description: typeof product.description === "string" ? product.description : null,
      images,
      priceOptions: product.priceOptions as DeliveryCatalogProduct["priceOptions"],
      offers: Array.isArray(product.offers) ? product.offers : undefined,
    });
  }
  return products;
}

export function parseCatalogPayload(
  status: number,
  data: Record<string, unknown> | null,
  storeId = DELIVERY_CATALOG_STORE_ID,
): DeliveryMenu | null {
  if (!data || data.code === "STORE_NOT_FOUND" || status < 200 || status >= 300 || data.ok === false) return null;
  if (data.storeId !== storeId) return null;
  const products = validDeliveryProducts(data.products);
  if (products.length === 0) return null;
  return { products, importedAt: String(data.importedAt || "") };
}

function cachedOrSnapshot(snapshot: DeliveryMenu): ResolvedDeliveryMenu {
  const saved = readDeliveryCatalogCache();
  return saved ? withSource(saved, "saved") : withSource(snapshot, "snapshot");
}

export async function loadDeliveryCatalog(
  catalogUrl: string,
  snapshot: DeliveryMenu,
  signal?: AbortSignal,
): Promise<ResolvedDeliveryMenu> {
  try {
    const timeout = AbortSignal.timeout(15000);
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const response = await fetch(catalogUrl, { signal: combined, next: { revalidate: 300 } });
    const textBody = await response.text();
    let data: Record<string, unknown> | null = null;
    try {
      data = JSON.parse(textBody) as Record<string, unknown>;
    } catch {
      data = null;
    }
    const parsed = parseCatalogPayload(response.status, data);
    if (parsed) {
      rememberDeliveryCatalog(parsed);
      return withSource(parsed, "live");
    }
    return cachedOrSnapshot(snapshot);
  } catch (error) {
    if (signal?.aborted) throw error;
    return cachedOrSnapshot(snapshot);
  }
}
