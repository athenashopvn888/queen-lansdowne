"use client";

import type { ResolvedDeliveryMenu } from "../lib/deliveryCatalog";
import DeliveryCatalog from "./DeliveryCatalog";
import IdVerificationChat from "./IdVerificationChat";
import "./delivery-experience.css";

export default function DeliveryContent({ initialMenu }: { initialMenu: ResolvedDeliveryMenu }) {
  return (
    <div className="qlc-delivery-scope">
      <DeliveryCatalog initialMenu={initialMenu} />
      <IdVerificationChat />
    </div>
  );
}
