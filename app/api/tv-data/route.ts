import { NextResponse } from "next/server";
import { allFlowers, allItems } from "../../lib/products";
import { getCigaretteSnapshot, reconcileSurfaceItems, snapshotHeaders, toPublicCigaretteState } from "../../lib/cigaretteFeed";
import { getTvData } from "../../lib/fullPos";

export const runtime = "nodejs";

// The handler runs every time. Cigarette on/off is re-read about every 60s
// inside the shared feed cache. This response itself is not cached.
export const revalidate = 0;

export async function GET(request: Request) {
  const type = new URL(request.url).searchParams.get("type") || "flowers";
  const snap = await getCigaretteSnapshot();
  const cigarettes = toPublicCigaretteState(snap);
  const cigHeaders = snapshotHeaders(snap);

  if (type === "cig") {
    return NextResponse.json(
      {
        on: cigarettes.tv,
        tvOn: cigarettes.tv,
        webOn: cigarettes.web,
        wording: snap.wording,
        live: snap.live,
      },
      { headers: { ...cigHeaders, "Cache-Control": "no-store" } },
    );
  }

  const { body, headers, dataset } = await getTvData({
    type,
    staticFlowers: allFlowers,
    staticItems: allItems,
  });

  let payload: unknown[] = body;
  if (type === "items" && Array.isArray(body)) {
    payload = reconcileSurfaceItems(dataset.items, [], cigarettes.tv);
    headers["x-tv-data-item-count"] = String(payload.length);
  }

  return NextResponse.json(payload, { headers: { ...headers, ...cigHeaders } });
}
