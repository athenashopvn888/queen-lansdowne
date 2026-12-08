import assert from "node:assert/strict";
import test from "node:test";
import {
  loadDeliveryCatalog,
  parseCatalogPayload,
  resetDeliveryCatalogCache,
  type DeliveryMenu,
} from "../app/lib/deliveryCatalog.ts";

const CATALOG_URL = "https://milestone-1-demo.vercel.app/api/catalog?store=QLC";
const IMPORTED_AT = "2026-11-25T00:00:13.239Z";

function product(id: string) {
  return {
    publicProductId: id,
    name: `Strain ${id}`,
    tier: "Exotics",
    category: "Indica",
    strain: "Indica",
    thc: "30%",
    effects: ["Calm"],
    description: null,
    images: [`https://example.test/${id}.webp`],
    priceOptions: [{ key: "weight_28g", label: "28g", price: 100 }],
  };
}

function catalog(count: number, extra: Record<string, unknown> = {}) {
  return {
    ok: true,
    storeId: "QLC",
    versionId: "fl-20261125000032-203af103",
    importedAt: IMPORTED_AT,
    products: Array.from({ length: count }, (_, index) => product(`p${index + 1}`)),
    ...extra,
  };
}

function snapshot(): DeliveryMenu {
  return {
    importedAt: "",
    products: [product("shipped")],
  };
}

function mockFetch(body: unknown, status = 200) {
  return async () => new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("a 49-product same-store catalog is the live menu", async () => {
  resetDeliveryCatalogCache();
  const original = globalThis.fetch;
  globalThis.fetch = mockFetch(catalog(49)) as typeof fetch;
  try {
    const menu = await loadDeliveryCatalog(CATALOG_URL, snapshot());
    assert.equal(menu.source, "live");
    assert.equal(menu.products.length, 49);
    assert.equal(menu.importedAt, IMPORTED_AT);
    assert.equal(menu.products[0]?.publicProductId, "p1");
    assert.equal(menu.products.some((item) => item.publicProductId === "shipped"), false);
  } finally {
    globalThis.fetch = original;
    resetDeliveryCatalogCache();
  }
});

test("a failed fetch keeps the last good menu, else the shipped snapshot", async () => {
  resetDeliveryCatalogCache();
  const original = globalThis.fetch;
  try {
    globalThis.fetch = mockFetch(catalog(49)) as typeof fetch;
    const live = await loadDeliveryCatalog(CATALOG_URL, snapshot());
    assert.equal(live.products.length, 49);

    globalThis.fetch = (async () => {
      throw new Error("network");
    }) as typeof fetch;
    const kept = await loadDeliveryCatalog(CATALOG_URL, snapshot());
    assert.equal(kept.source, "saved");
    assert.equal(kept.products.length, 49);
    assert.equal(kept.importedAt, live.importedAt);
    assert.equal(kept.products[0]?.publicProductId, "p1");

    resetDeliveryCatalogCache();
    const shipped = await loadDeliveryCatalog(CATALOG_URL, snapshot());
    assert.equal(shipped.source, "snapshot");
    assert.equal(shipped.products.length, 1);
    assert.equal(shipped.products[0]?.publicProductId, "shipped");
  } finally {
    globalThis.fetch = original;
    resetDeliveryCatalogCache();
  }
});

test("a bad payload does not replace the last good menu", () => {
  const live = parseCatalogPayload(200, catalog(49));
  assert.ok(live);
  assert.equal(live.products.length, 49);
  assert.equal(parseCatalogPayload(500, catalog(49)), null);
  assert.equal(parseCatalogPayload(200, catalog(49, { storeId: "OTHER" })), null);
  assert.equal(parseCatalogPayload(200, catalog(49, { ok: false })), null);
  assert.equal(parseCatalogPayload(200, catalog(49, { products: [] })), null);
  assert.equal(parseCatalogPayload(200, null), null);
  assert.equal(parseCatalogPayload(200, { code: "STORE_NOT_FOUND", ok: false, storeId: "QLC" }), null);
});
