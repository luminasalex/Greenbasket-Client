"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  Boxes,
  CircleOff,
  ClipboardList,
  Package,
  RefreshCw,
  Store,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatCurrency, getApiErrorMessage } from "@/lib/cart-checkout";
import {
  buildInventorySummaryRows,
  buildOrderSummaryRows,
  paginateManagerRows,
  type ManagerDashboardStats,
} from "@/lib/manager-dashboard";

const PAGE_SIZE = 5;

const ORDER_STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  ready_for_delivery: "Ready for delivery",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
} as const;

type DashboardState =
  | { status: "loading" }
  | { status: "success"; data: ManagerDashboardStats }
  | { status: "error"; message: string };

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function ErrorPanel({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {message}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => window.location.reload()}
      >
        <RefreshCw aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  detail,
  icon: Icon,
  highlight = false,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Store;
  highlight?: boolean;
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <p
            className={`mt-2 break-words text-xl font-semibold tabular-nums sm:text-2xl ${
              highlight && value !== "0" ? "text-amber-700" : "text-slate-950"
            }`}
          >
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
        <span
          className={`shrink-0 rounded-lg p-3 ${
            highlight
              ? "bg-amber-50 text-amber-700"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </CardContent>
    </Card>
  );
}

function LoadingDashboard() {
  return (
    <div className="space-y-8" role="status">
      <div>
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-3 h-8 w-64" />
        <span className="sr-only">Loading your store dashboard...</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index}>
            <CardContent className="space-y-3 p-5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-3 w-36" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Skeleton className="h-72 rounded-lg" />
        <Skeleton className="h-72 rounded-lg" />
      </div>
    </div>
  );
}

function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
      <p className="text-sm text-slate-600" aria-live="polite">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center px-6 py-10 text-center"
    >
      <CircleOff className="h-8 w-8 text-slate-400" aria-hidden="true" />
      <p className="mt-3 text-sm text-slate-600">{message}</p>
    </div>
  );
}

function InventorySummary({
  stats,
}: {
  stats: ManagerDashboardStats["products"];
}) {
  const rows = buildInventorySummaryRows(stats);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Inventory summary</CardTitle>
        <CardDescription>
          Store-scoped stock totals. Low stock uses the backend default of fewer
          than 10 units.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <EmptyState message="No products are currently assigned to this store." />
        ) : (
          <>
            <div
              className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
              role="region"
              aria-label="Inventory summary table"
              tabIndex={0}
            >
              <table className="w-full min-w-[28rem] text-left text-sm">
                <caption className="sr-only">
                  Store inventory totals and stock indicators
                </caption>
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Inventory metric
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      Products
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => (
                    <tr key={row.label} className="bg-white">
                      <td className="px-4 py-3 font-medium text-slate-800">
                        <span className="flex items-center gap-2">
                          {row.label}
                          {row.label === "Low stock" && (
                            <Badge
                              variant={
                                row.count > 0 ? "destructive" : "outline"
                              }
                            >
                              {row.count > 0 ? "Attention" : "Clear"}
                            </Badge>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {formatNumber(row.count)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
              Product names, exact stock levels, and product-level records are
              not returned by the authorized manager dashboard API.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function OrderStatusSummary({
  stats,
}: {
  stats: ManagerDashboardStats["orders"];
}) {
  const rows = buildOrderSummaryRows(stats);
  const [page, setPage] = useState(1);
  const paginated = paginateManagerRows(rows, page, PAGE_SIZE);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Order status summary</CardTitle>
        <CardDescription>
          Counts for orders belonging to your active store.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <EmptyState message="No orders have been recorded for this store." />
        ) : (
          <>
            <div
              className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
              role="region"
              aria-label="Order status summary table"
              tabIndex={0}
            >
              <table className="w-full min-w-[28rem] text-left text-sm">
                <caption className="sr-only">
                  Store orders by current status
                </caption>
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Status
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      Orders
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.items.map((row) => (
                    <tr key={row.status} className="bg-white">
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {ORDER_STATUS_LABELS[row.status]}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {formatNumber(row.count)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={paginated.page}
              totalPages={paginated.totalPages}
              onPageChange={setPage}
            />
            <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
              Individual store orders are not available through the existing
              authorized manager dashboard APIs.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DailySalesChart({
  dailySales,
}: {
  dailySales: ManagerDashboardStats["dailySales"];
}) {
  if (dailySales.length === 0) {
    return (
      <EmptyState message="No daily sales data is available for the selected period." />
    );
  }

  const width = 720;
  const height = 260;
  const inset = { top: 20, right: 20, bottom: 34, left: 20 };
  const plotWidth = width - inset.left - inset.right;
  const plotHeight = height - inset.top - inset.bottom;
  const maxRevenue = Math.max(...dailySales.map((point) => point.revenue), 0);
  const points = dailySales.map((point, index) => {
    const x =
      inset.left +
      (dailySales.length === 1
        ? plotWidth / 2
        : (index / (dailySales.length - 1)) * plotWidth);
    const y =
      inset.top +
      plotHeight -
      (maxRevenue === 0 ? 0 : (point.revenue / maxRevenue) * plotHeight);

    return { x, y, ...point };
  });
  const polyline = points.map(({ x, y }) => `${x},${y}`).join(" ");

  return (
    <div className="px-4 pb-4">
      <div className="mb-2 flex flex-col gap-1 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <span>
          {dailySales[0]?.date} to {dailySales[dailySales.length - 1]?.date}
        </span>
        <span className="font-medium text-slate-700">
          {formatCurrency(maxRevenue)} peak daily revenue
        </span>
      </div>
      <div className="overflow-hidden rounded-lg bg-slate-50 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-labelledby="daily-sales-chart-title daily-sales-chart-description"
          className="h-56 w-full"
          preserveAspectRatio="none"
        >
          <title id="daily-sales-chart-title">Daily store revenue</title>
          <desc id="daily-sales-chart-description">
            Revenue by date for the last 30 days. The adjacent table contains
            exact daily values.
          </desc>
          <line
            x1={inset.left}
            y1={inset.top + plotHeight}
            x2={width - inset.right}
            y2={inset.top + plotHeight}
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <polyline
            points={polyline}
            fill="none"
            stroke="#047857"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {points.map((point) => (
            <circle
              key={point.date}
              cx={point.x}
              cy={point.y}
              r="3"
              fill="#047857"
            >
              <title>
                {point.date}: {formatCurrency(point.revenue)} (
                {formatNumber(point.orders)} orders)
              </title>
            </circle>
          ))}
        </svg>
      </div>
    </div>
  );
}

function DailySalesTable({
  dailySales,
}: {
  dailySales: ManagerDashboardStats["dailySales"];
}) {
  const [page, setPage] = useState(1);
  const paginated = paginateManagerRows(dailySales, page, PAGE_SIZE);

  if (dailySales.length === 0) {
    return <EmptyState message="No daily sales rows are available." />;
  }

  return (
    <>
      <div
        className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
        role="region"
        aria-label="Daily sales table"
        tabIndex={0}
      >
        <table className="w-full min-w-[32rem] text-left text-sm">
          <caption className="sr-only">
            Daily sales totals including date, order count, and revenue
          </caption>
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Date
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Orders
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Revenue
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginated.items.map((point) => (
              <tr key={point.date} className="bg-white">
                <td className="px-4 py-3 text-slate-700">{point.date}</td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                  {formatNumber(point.orders)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                  {formatCurrency(point.revenue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination
        page={paginated.page}
        totalPages={paginated.totalPages}
        onPageChange={setPage}
      />
    </>
  );
}

function UnsupportedOperations() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Package className="h-5 w-5 text-slate-500" aria-hidden="true" />
          <h2 className="font-semibold text-slate-900">Product records</h2>
          <Badge variant="outline">Unavailable</Badge>
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          The manager stats API returns inventory totals only. The public
          product listing is not scoped or authorized to the signed-in manager,
          so it is not used for store inventory rows.
        </p>
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Truck className="h-5 w-5 text-slate-500" aria-hidden="true" />
          <h2 className="font-semibold text-slate-900">
            Order list and status updates
          </h2>
          <Badge variant="outline">Unavailable</Badge>
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Existing order list APIs are customer-only. No manager-authorized
          store order listing or status transition endpoint is available for
          ready-for-delivery or out-for-delivery actions.
        </p>
      </div>
    </div>
  );
}

export default function StoreDashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardState>({
    status: "loading",
  });

  useEffect(() => {
    let cancelled = false;

    api
      .get<ManagerDashboardStats>(
        "/api/dashboard/manager/stats?salesDays=30&lowStockThreshold=10",
        { cache: "no-store" },
      )
      .then((data) => {
        if (!cancelled) setDashboard({ status: "success", data });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setDashboard({
            status: "error",
            message: getApiErrorMessage(
              error,
              "Unable to load your store dashboard.",
            ),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (dashboard.status === "loading") {
    return <LoadingDashboard />;
  }

  if (dashboard.status === "error") {
    return <ErrorPanel message={dashboard.message} />;
  }

  const { data } = dashboard;

  return (
    <div className="space-y-8">
      <header>
        <p className="flex items-center gap-2 text-sm font-medium uppercase tracking-wide text-emerald-700">
          <Store className="h-4 w-4" aria-hidden="true" />
          Store workspace
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-950 sm:text-3xl">
          {data.storeName}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Store data is resolved and scoped by the authorized manager dashboard
          API.
        </p>
      </header>

      <section aria-label="Store overview">
        <div className="mb-4 flex items-center gap-2">
          <Boxes className="h-5 w-5 text-emerald-700" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900">
            Store overview
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Products"
            value={formatNumber(data.products.total)}
            detail={`${formatNumber(data.products.active)} active · ${formatNumber(data.products.inactive)} inactive`}
            icon={Package}
          />
          <SummaryCard
            label="Low stock"
            value={formatNumber(data.products.lowStock)}
            detail="Products with stock below 10 units"
            icon={Boxes}
            highlight
          />
          <SummaryCard
            label="Orders"
            value={formatNumber(data.orders.total)}
            detail={`${formatNumber(data.orders.byStatus.processing)} processing`}
            icon={ClipboardList}
          />
          <SummaryCard
            label="Gross revenue"
            value={formatCurrency(data.orders.grossRevenue)}
            detail={`${formatCurrency(data.orders.paidRevenue)} paid revenue`}
            icon={BarChart3}
          />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <InventorySummary stats={data.products} />
        <OrderStatusSummary stats={data.orders} />
      </div>

      <section aria-labelledby="sales-heading">
        <Card>
          <CardHeader>
            <CardTitle id="sales-heading" className="text-lg">
              Sales performance
            </CardTitle>
            <CardDescription>
              Daily store revenue for the last 30 days from the authorized
              manager statistics response.
            </CardDescription>
          </CardHeader>
          <DailySalesChart dailySales={data.dailySales} />
          <DailySalesTable dailySales={data.dailySales} />
        </Card>
      </section>

      <UnsupportedOperations />
    </div>
  );
}
