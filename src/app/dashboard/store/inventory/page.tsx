"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ErrorPanel,
  InventorySummary,
  LoadingDashboard,
  OrderStatusSummary,
  StorePageHeader,
  useManagerStats,
} from "../store-shared";

export default function StoreInventoryPage() {
  const dashboard = useManagerStats();

  if (dashboard.status === "loading") {
    return <LoadingDashboard />;
  }

  if (dashboard.status === "error") {
    return <ErrorPanel message={dashboard.message} />;
  }

  const { data } = dashboard;

  return (
    <div className="space-y-8">
      <StorePageHeader
        title="Inventory management"
        description={`Store-scoped stock levels and order status breakdowns for ${data.storeName}.`}
        action={
          <Button
            asChild
            variant="outline"
            className="shrink-0 whitespace-nowrap bg-white"
          >
            <Link href="/dashboard/store/products">
              Manage product stock
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <InventorySummary stats={data.products} />
        <OrderStatusSummary stats={data.orders} />
      </div>
    </div>
  );
}
