"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  buildOrderStatusChartRows,
  buildPaymentProviderChartRows,
  type PlatformStats,
} from "@/lib/admin-dashboard";

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function ChartEmptyState() {
  return (
    <p className="rounded-xl border border-dashed border-slate-200 bg-panel-canvas px-4 py-12 text-center text-sm text-panel-gray">
      No aggregate data is available yet.
    </p>
  );
}

function OrderStatusBarChart({ stats }: { stats: PlatformStats["orders"] }) {
  const rows = buildOrderStatusChartRows(stats);
  if (rows.length === 0) return <ChartEmptyState />;

  const width = 620;
  const rowHeight = 36;
  const top = 14;
  const maxBarWidth = 340;
  const maxCount = Math.max(...rows.map((row) => row.count), 1);
  const height = top * 2 + rowHeight * rows.length;

  return (
    <figure>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-labelledby="admin-orders-chart-title admin-orders-chart-description"
        className="h-64 w-full"
        preserveAspectRatio="xMinYMin meet"
      >
        <title id="admin-orders-chart-title">Orders by status</title>
        <desc id="admin-orders-chart-description">
          Platform order counts grouped by order status.
        </desc>
        {rows.map((row, index) => {
          const y = top + index * rowHeight;
          const barWidth = (row.count / maxCount) * maxBarWidth;
          return (
            <g key={row.label}>
              <text
                x="0"
                y={y + 20}
                className="fill-slate-600"
                fontSize="12"
                fontWeight="500"
              >
                {row.label}
              </text>
              <rect
                x="170"
                y={y + 6}
                width={maxBarWidth}
                height="18"
                rx="6"
                fill="#F1F5F3"
              />
              <rect
                x="170"
                y={y + 6}
                width={barWidth}
                height="18"
                rx="6"
                fill={row.color}
              >
                <title>
                  {row.label}: {formatNumber(row.count)} orders
                </title>
              </rect>
              <text
                x="530"
                y={y + 20}
                className="fill-slate-900"
                fontSize="12"
                fontWeight="600"
                textAnchor="end"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {formatNumber(row.count)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="sr-only">
        Bar chart showing platform order counts by status.
      </figcaption>
    </figure>
  );
}

function PaymentProviderPieChart({
  summary,
}: {
  summary: PlatformStats["payments"];
}) {
  const rows = buildPaymentProviderChartRows(summary);
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (total === 0) return <ChartEmptyState />;

  const radius = 39;
  const circumference = 2 * Math.PI * radius;
  const segments = rows.reduce<{
    rows: Array<(typeof rows)[number] & { length: number; offset: number }>;
    offset: number;
  }>(
    (result, row) => {
      const length = (row.count / total) * circumference;
      return {
        rows: [...result.rows, { ...row, length, offset: result.offset }],
        offset: result.offset + length,
      };
    },
    { rows: [], offset: 0 },
  ).rows;

  return (
    <figure className="flex flex-col items-center gap-6 py-4 sm:flex-row sm:justify-center sm:gap-10">
      <svg
        viewBox="0 0 100 100"
        role="img"
        aria-labelledby="admin-payment-chart-title admin-payment-chart-description"
        className="h-44 w-44 shrink-0"
      >
        <title id="admin-payment-chart-title">
          Payment transactions by provider
        </title>
        <desc id="admin-payment-chart-description">
          Cash on delivery: {formatNumber(summary.byProvider.cod.count)}.
          SSLCommerz: {formatNumber(summary.byProvider.sslcommerz.count)}.
        </desc>
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#E8EEEB"
          strokeWidth="15"
        />
        {segments.map((segment) => (
          <circle
            key={segment.label}
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={segment.color}
            strokeWidth="15"
            strokeDasharray={`${segment.length} ${circumference - segment.length}`}
            strokeDashoffset={-segment.offset}
            transform="rotate(-90 50 50)"
          />
        ))}
        <text
          x="50"
          y="48"
          textAnchor="middle"
          className="fill-slate-900"
          fontSize="13"
          fontWeight="700"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {formatNumber(total)}
        </text>
        <text
          x="50"
          y="61"
          textAnchor="middle"
          className="fill-slate-500"
          fontSize="7"
        >
          payments
        </text>
      </svg>
      <figcaption className="w-full max-w-[14rem] space-y-3">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-panel-canvas/70 px-3.5 py-2.5 text-sm"
          >
            <span className="flex items-center gap-2.5 text-slate-700">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: row.color }}
                aria-hidden="true"
              />
              {row.label}
            </span>
            <span className="font-semibold tabular-nums text-slate-900">
              {formatNumber(row.count)}
            </span>
          </div>
        ))}
      </figcaption>
    </figure>
  );
}

export function AdminAggregateCharts({ stats }: { stats: PlatformStats }) {
  return (
    <section
      id="analytics"
      aria-labelledby="admin-analytics-heading"
      className="scroll-mt-24"
    >
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="admin-analytics-heading"
            className="font-display text-xl font-semibold tracking-tight text-slate-900"
          >
            Reports &amp; analytics
          </h2>
          <p className="mt-1 text-sm text-panel-gray">
            Order distribution and payment provider breakdown from the platform
            statistics API.
          </p>
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="border-slate-200/80 bg-white shadow-card">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="font-display text-base font-semibold text-slate-900">
              Orders by status
            </CardTitle>
            <CardDescription className="text-panel-gray">
              Platform-wide order counts by current status.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="overflow-x-auto">
              <div className="min-w-[34rem]">
                <OrderStatusBarChart stats={stats.orders} />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/80 bg-white shadow-card">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="font-display text-base font-semibold text-slate-900">
              Payments by provider
            </CardTitle>
            <CardDescription className="text-panel-gray">
              Transaction counts grouped by payment provider.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <PaymentProviderPieChart summary={stats.payments} />
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
