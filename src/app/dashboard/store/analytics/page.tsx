"use client";

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DailySalesChart,
  DailySalesTable,
  ErrorPanel,
  LoadingDashboard,
  StorePageHeader,
  useManagerStats,
} from "../store-shared";

export default function StoreAnalyticsPage() {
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
        title="Reports & analytics"
        description={`30-day revenue trends and daily order performance for ${data.storeName}.`}
      />

      <section aria-labelledby="sales-heading">
        <Card className="overflow-hidden border-slate-200/80 shadow-sm">
          <CardHeader>
            <CardTitle id="sales-heading" className="font-display text-xl">
              Sales performance
            </CardTitle>
            <CardDescription className="text-panel-gray">
              Daily store revenue for the last 30 days from the authorized
              manager statistics response.
            </CardDescription>
          </CardHeader>
          <DailySalesChart dailySales={data.dailySales} />
          <DailySalesTable dailySales={data.dailySales} />
        </Card>
      </section>
    </div>
  );
}
