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
    <p className="rounded-lg bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
      No aggregate data is available yet.
    </p>
  );
}

function OrderStatusBarChart({ stats }: { stats: PlatformStats["orders"] }) {
  const rows = buildOrderStatusChartRows(stats);
  if (rows.length === 0) return <ChartEmptyState />;

  const width = 620;
  const rowHeight = 34;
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
              <text x="0" y={y + 20} className="fill-slate-600" fontSize="12">
                {row.label}
              </text>
              <rect
                x="170"
                y={y + 5}
                width={barWidth}
                height="20"
                rx="4"
                fill={row.color}
              >
                <title>
                  {row.label}: {formatNumber(row.count)} orders
                </title>
              </rect>
              <text
                x="525"
                y={y + 20}
                className="fill-slate-700"
                fontSize="12"
                textAnchor="end"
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
    <figure className="flex flex-col items-center gap-5 py-3 sm:flex-row sm:justify-center">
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
          stroke="#e2e8f0"
          strokeWidth="16"
        />
        {segments.map((segment) => (
          <circle
            key={segment.label}
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={segment.color}
            strokeWidth="16"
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
          fontSize="12"
          fontWeight="600"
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
      <figcaption className="space-y-3">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-2 text-sm">
            <span
              className="h-3 w-3 rounded-sm"
              style={{ backgroundColor: row.color }}
              aria-hidden="true"
            />
            <span className="text-slate-600">{row.label}</span>
            <span className="font-medium tabular-nums text-slate-900">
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
    <section aria-labelledby="admin-analytics-heading">
      <div className="mb-4">
        <h2
          id="admin-analytics-heading"
          className="text-lg font-semibold text-slate-900"
        >
          Platform analytics
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Visualizations use the existing aggregate dashboard response.
        </p>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Orders by status</CardTitle>
            <CardDescription>
              Platform-wide order counts by current status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <div className="min-w-[34rem]">
                <OrderStatusBarChart stats={stats.orders} />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payments by provider</CardTitle>
            <CardDescription>
              Transaction counts grouped by payment provider.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PaymentProviderPieChart summary={stats.payments} />
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
