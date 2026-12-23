"use client";

import { OrdersPanel } from "../manager-management";
import { StorePageHeader } from "../store-shared";

export default function StoreOrdersPage() {
  return (
    <div className="space-y-8">
      <StorePageHeader
        title="Order management"
        description="Review customer orders for your store and perform eligible fulfillment status updates."
      />

      <OrdersPanel />
    </div>
  );
}
