"use client";

import { useEffect, useState } from "react";
import { FLEET_BLOB_ORIGIN, FLEET_STORE_CODE } from "../lib/fleet/config";
import styles from "./DeliveryNotice.module.css";

type Copy = { badge: string; title: string; price: string; benefit: string };

function resolveNotice(data: unknown): Copy | null {
  const state = data as { version?: number; stores?: Record<string, boolean>; copy?: Copy };
  if (FLEET_STORE_CODE !== "QLC01" || state?.version !== 1 || state.stores?.QL !== true) return null;
  const copy = state.copy;
  if (!copy || ![copy.badge, copy.title, copy.price, copy.benefit].every(
    field => typeof field === "string" && field.trim() && field.length <= 80
  )) return null;
  return copy;
}

export default function DeliveryNotice() {
  const [copy, setCopy] = useState<Copy | null>(null);
  useEffect(() => {
    let pending: AbortController | undefined;
    async function refresh() {
      pending?.abort();
      if (document.hidden) {
        setCopy(null);
        return;
      }
      const request = new AbortController();
      pending = request;
      const timer = setTimeout(() => request.abort(), 5000);
      try {
        const response = await fetch(FLEET_BLOB_ORIGIN + "/delivery-notice/v1.json", {
          cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: request.signal
        });
        const next = response.ok ? resolveNotice(await response.json()) : null;
        if (pending === request) setCopy(next);
      } catch {
        if (pending === request) setCopy(null);
      } finally {
        clearTimeout(timer);
      }
    }
    void refresh();
    const interval = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
      pending?.abort();
      pending = undefined;
    };
  }, []);
  if (!copy) return null;
  return (
    <aside className={styles.notice} data-delivery-notice="QLC01">
      <span className={styles.badge}>{copy.badge}</span>
      <strong>{copy.title}</strong>
      <span>{copy.price}</span>
      <b>{copy.benefit}</b>
    </aside>
  );
}
