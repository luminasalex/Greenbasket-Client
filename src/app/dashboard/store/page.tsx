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
import { ManagerManagement } from "./manager-management";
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
      className="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50/90 p-5 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {message}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="shrink-0 whitespace-nowrap bg-white"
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
  const showAmber = highlight && value !== "0";
  return (
    <Card className="border-slate-200/80 shadow-sm transition-shadow hover:shadow-md">
      <CardContent className="flex items-start justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-panel-gray">
            {label}
          </p>
          <p
            className={`mt-2.5 break-words text-2xl font-semibold tabular-nums tracking-tight sm:text-[1.7rem] ${
              showAmber ? "text-amber-700" : "text-slate-950"
            }`}
          >
            {value}
          </p>
          <p className="mt-1.5 text-xs text-panel-gray">{detail}</p>
        </div>
        <span
          className={`shrink-0 rounded-xl p-3 ${
            highlight
              ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80"
              : "bg-panel-forest/10 text-panel-forest"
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
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-3 h-8 w-64" />
        <span className="sr-only">Loading your store dashboard...</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index} className="border-slate-200/80 shadow-sm">
            <CardContent className="space-y-3 p-6">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-3 w-36" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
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
    <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-panel-canvas/60 px-5 py-3.5">
      <p className="text-xs font-medium tabular-nums text-panel-gray sm:text-sm" aria-live="polite">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="bg-white"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="bg-white"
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
      className="flex flex-col items-center px-6 py-12 text-center"
    >
      <CircleOff className="h-8 w-8 text-slate-300" aria-hidden="true" />
      <p className="mt-3 text-sm text-panel-gray">{message}</p>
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
    <Card
      id="inventory"
      className="scroll-mt-24 overflow-hidden border-slate-200/80 shadow-sm"
    >
      <CardHeader>
        <CardTitle className="font-display text-lg">Inventory summary</CardTitle>
        <CardDescription className="text-panel-gray">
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
              className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-panel-forest"
              role="region"
              aria-label="Inventory summary table"
              tabIndex={0}
            >
              <table className="w-full min-w-[28rem] text-left text-sm">
                <caption className="sr-only">
                  Store inventory totals and stock indicators
                </caption>
                <thead className="border-y border-slate-100 bg-panel-canvas/90 text-[11px] uppercase tracking-wider text-panel-gray">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Inventory metric
                    </th>
                    <th
                      scope="col"
                      className="px-5 py-3 text-right font-semibold"
                    >
                      Products
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => (
                    <tr
                      key={row.label}
                      className="bg-white transition-colors hover:bg-panel-canvas/60"
                    >
                      <td className="px-5 py-3.5 font-medium text-slate-800">
                        <span className="flex items-center gap-2.5">
                          {row.label}
                          {row.label === "Low stock" && (
                            <Badge
                              variant="outline"
                              className={
                                row.count > 0
                                  ? "rounded-md border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900"
                                  : "rounded-md border-panel-fresh/30 bg-panel-fresh/10 px-2 py-0.5 text-[11px] font-medium text-panel-forest"
                              }
                            >
                              {row.count > 0 ? "Attention" : "Clear"}
                            </Badge>
                          )}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                        {formatNumber(row.count)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-slate-100 bg-panel-canvas/40 px-5 py-3 text-xs text-panel-gray">
              Review and manage individual products in the product list below.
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
    <Card className="overflow-hidden border-slate-200/80 shadow-sm">
      <CardHeader>
        <CardTitle className="font-display text-lg">
          Order status summary
        </CardTitle>
        <CardDescription className="text-panel-gray">
          Counts for orders belonging to your active store.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <EmptyState message="No orders have been recorded for this store." />
        ) : (
          <>
            <div
              className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-panel-forest"
              role="region"
              aria-label="Order status summary table"
              tabIndex={0}
            >
              <table className="w-full min-w-[28rem] text-left text-sm">
                <caption className="sr-only">
                  Store orders by current status
                </caption>
                <thead className="border-y border-slate-100 bg-panel-canvas/90 text-[11px] uppercase tracking-wider text-panel-gray">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Status
                    </th>
                    <th
                      scope="col"
                      className="px-5 py-3 text-right font-semibold"
                    >
                      Orders
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.items.map((row) => (
                    <tr
                      key={row.status}
                      className="bg-white transition-colors hover:bg-panel-canvas/60"
                    >
                      <td className="px-5 py-3.5 font-medium text-slate-800">
                        {ORDER_STATUS_LABELS[row.status]}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-900">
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
            <p className="border-t border-slate-100 bg-panel-canvas/40 px-5 py-3 text-xs text-panel-gray">
              Review individual orders and eligible delivery actions in the
              order list below.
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
  const inset = { top: 20, right: 20, bottom: 30, left: 20 };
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
  const baselineY = inset.top + plotHeight;
  const areaPoints = [
    `${points[0]?.x ?? inset.left},${baselineY}`,
    polyline,
    `${points[points.length - 1]?.x ?? width - inset.right},${baselineY}`,
  ].join(" ");

  return (
    <div className="px-5 pb-5 sm:px-6">
      <div className="mb-3 flex flex-col gap-1 text-xs text-panel-gray sm:flex-row sm:items-center sm:justify-between">
        <span className="tabular-nums">
          {dailySales[0]?.date} to {dailySales[dailySales.length - 1]?.date}
        </span>
        <span className="font-semibold tabular-nums text-panel-forest">
          {formatCurrency(maxRevenue)} peak daily revenue
        </span>
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-100 bg-panel-canvas/70 p-3">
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
          <defs>
            <linearGradient id="storeSalesFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2E8B57" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#2E8B57" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((ratio) => (
            <line
              key={ratio}
              x1={inset.left}
              y1={inset.top + plotHeight * ratio}
              x2={width - inset.right}
              y2={inset.top + plotHeight * ratio}
              stroke="#e2e8f0"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          ))}
          <line
            x1={inset.left}
            y1={baselineY}
            x2={width - inset.right}
            y2={baselineY}
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <polygon points={areaPoints} fill="url(#storeSalesFill)" />
          <polyline
            points={polyline}
            fill="none"
            stroke="#064B38"
            strokeWidth="2.75"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {points.map((point) => (
            <circle
              key={point.date}
              cx={point.x}
              cy={point.y}
              r="3.25"
              fill="#FFFFFF"
              stroke="#064B38"
              strokeWidth="2"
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
        className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-panel-forest"
        role="region"
        aria-label="Daily sales table"
        tabIndex={0}
      >
        <table className="w-full min-w-[32rem] text-left text-sm">
          <caption className="sr-only">
            Daily sales totals including date, order count, and revenue
          </caption>
          <thead className="border-y border-slate-100 bg-panel-canvas/90 text-[11px] uppercase tracking-wider text-panel-gray">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">
                Date
              </th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">
                Orders
              </th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">
                Revenue
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginated.items.map((point) => (
              <tr
                key={point.date}
                className="bg-white transition-colors hover:bg-panel-canvas/60"
              >
                <td className="px-5 py-3.5 tabular-nums text-slate-700">
                  {point.date}
                </td>
                <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">
                  {formatNumber(point.orders)}
                </td>
                <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-950">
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
      <header
        id="overview"
        className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7"
      >
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-panel-fresh">
          <Store className="h-3.5 w-3.5" aria-hidden="true" />
          Store workspace
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
          {data.storeName}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-panel-gray">
          Store data is resolved and scoped by the authorized manager dashboard
          API.
        </p>
      </header>

      <section aria-label="Store overview">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-panel-forest/10 text-panel-forest">
            <Boxes className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="font-display text-lg font-semibold text-slate-900">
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

      <section
        id="sales"
        aria-labelledby="sales-heading"
        className="scroll-mt-24"
      >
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

      <ManagerManagement />
    </div>
  );
}
