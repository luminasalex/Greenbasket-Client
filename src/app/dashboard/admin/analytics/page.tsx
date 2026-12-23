"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/cart-checkout";
import type { PlatformStats } from "@/lib/admin-dashboard";
import { AdminAggregateCharts } from "../admin-charts";
import {
  AdminPageHeader,
  ResourceError,
  type ResourceState,
} from "../admin-shared";

export default function AdminAnalyticsPage() {
  const [stats, setStats] = useState<ResourceState<PlatformStats>>({
    status: "loading",
  });

  useEffect(() => {
    let cancelled = false;

    api
      .get<PlatformStats>("/api/dashboard/admin/stats", { cache: "no-store" })
      .then((data) => {
        if (!cancelled) setStats({ status: "success", data });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setStats({
            status: "error",
            message: getApiErrorMessage(
              error,
              "Unable to load platform analytics.",
            ),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Platform administration"
        title="Reports & analytics"
        description="Aggregate store, inventory, order, and revenue visualizations from the authorized platform statistics API."
      />

      {stats.status === "loading" ? (
        <div className="grid gap-6 xl:grid-cols-2" role="status">
          <span className="sr-only">Loading platform charts...</span>
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : stats.status === "error" ? (
        <ResourceError message={stats.message} />
      ) : (
        <AdminAggregateCharts stats={stats.data} />
      )}
    </div>
  );
}
