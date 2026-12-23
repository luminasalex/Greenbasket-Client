"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Clock3,
  Package,
  RefreshCw,
  Sparkles,
  ShoppingBag,
  ShoppingCart,
  UserRound,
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
import { PaymentNowButton } from "@/components/orders/payment-now-button";
import { api } from "@/lib/api";
import {
  formatCurrency,
  getApiErrorMessage,
  type Order,
  type OrderStatus,
} from "@/lib/cart-checkout";

const ORDERS_PER_PAGE = 5;

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "ready_for_delivery",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

interface CustomerOrderOverview {
  totalOrders: number;
  totalSpent: number;
  pendingPayments: number;
  byStatus: Record<OrderStatus, number>;
}

interface CustomerDashboardResponse {
  overview: CustomerOrderOverview;
  recentOrders: Order[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

type DashboardState =
  | { status: "loading" }
  | { status: "success"; data: CustomerDashboardResponse }
  | { status: "error"; message: string };

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(date);
}

function getOrderStatusVariant(
  status: OrderStatus,
): "default" | "secondary" | "destructive" | "outline" {
  if (status === "cancelled") return "destructive";
  if (status === "delivered") return "default";
  if (status === "pending") return "outline";
  return "secondary";
}

function statusLabel(status: OrderStatus): string {
  return status.replaceAll("_", " ");
}

function DashboardLoading() {
  return (
    <div className="space-y-8" role="status">
      <div>
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-3 h-9 w-64" />
        <span className="sr-only">Loading your customer dashboard...</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Card key={index}>
            <CardContent className="space-y-3 p-5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-3 w-36" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Skeleton className="h-44 rounded-xl" />
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}

function DashboardError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="flex items-start gap-2.5">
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

function OverviewCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Package;
}) {
  return (
    <Card className="transition-shadow hover:shadow-card-hover">
      <CardContent className="flex items-start justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 break-words font-display text-2xl font-semibold tabular-nums text-foreground sm:text-3xl">
            {value}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">{detail}</p>
        </div>
        <span className="shrink-0 rounded-xl bg-forest-50 p-3 text-primary ring-1 ring-forest-200/70">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </CardContent>
    </Card>
  );
}

function QuickLink({
  href,
  label,
  description,
  icon: Icon,
}: {
  href: string;
  label: string;
  description: string;
  icon: typeof ShoppingCart;
}) {
  return (
    <Link
      href={href}
      className="group flex min-h-24 items-center justify-between gap-4 rounded-xl border border-border/80 bg-white p-5 shadow-card transition-all hover:border-forest-200 hover:bg-forest-50/40 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex min-w-0 items-center gap-3.5">
        <span className="shrink-0 rounded-xl bg-forest-50 p-3 text-primary ring-1 ring-forest-200/70 transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block font-semibold text-foreground">{label}</span>
          <span className="mt-0.5 block break-words text-xs text-muted-foreground">
            {description}
          </span>
        </span>
      </span>
      <ArrowRight
        className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary"
        aria-hidden="true"
      />
    </Link>
  );
}

function StatusSummary({ overview }: { overview: CustomerOrderOverview }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-xl">
          Order status overview
        </CardTitle>
        <CardDescription>
          Current status totals for your orders.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {overview.totalOrders === 0 ? (
          <p
            role="status"
            className="rounded-xl bg-background px-4 py-8 text-center text-sm text-muted-foreground"
          >
            Order status counts will appear here after your first order.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
            {ORDER_STATUSES.map((status) => (
              <div
                key={status}
                className="rounded-xl border border-border/70 bg-background/70 p-3.5"
              >
                <p className="text-xs capitalize leading-5 text-muted-foreground">
                  {statusLabel(status)}
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                  {formatNumber(overview.byStatus[status])}
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RecentOrders({
  data,
  onPageChange,
}: {
  data: CustomerDashboardResponse;
  onPageChange: (page: number) => void;
}) {
  if (data.recentOrders.length === 0) {
    return (
      <Card>
        <CardContent
          role="status"
          className="flex flex-col items-center px-6 py-12 text-center"
        >
          <span className="rounded-full bg-forest-50 p-4 text-primary ring-1 ring-forest-200">
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-xl font-semibold text-foreground">
            No orders yet
          </h3>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Your recent orders and their delivery status will appear here after
            checkout.
          </p>
          <Button asChild className="mt-6">
            <Link href="/shop">Browse products</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div
        className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
        role="region"
        aria-label="Recent orders table"
        tabIndex={0}
      >
        <table className="w-full min-w-[42rem] text-left text-sm">
          <caption className="sr-only">
            Recent orders showing order identifier, date, status, payment, and
            total
          </caption>
          <thead className="border-b border-border/80 bg-background/80 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-3.5 font-semibold">
                Order
              </th>
              <th scope="col" className="px-5 py-3.5 font-semibold">
                Date
              </th>
              <th scope="col" className="px-5 py-3.5 font-semibold">
                Status
              </th>
              <th scope="col" className="px-5 py-3.5 font-semibold">
                Payment
              </th>
              <th scope="col" className="px-5 py-3.5 text-right font-semibold">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {data.recentOrders.map((order) => (
              <tr
                key={order._id}
                className="bg-white transition-colors hover:bg-forest-50/40"
              >
                <td
                  className="whitespace-nowrap px-5 py-3.5 font-semibold tabular-nums text-foreground"
                  title={order._id}
                >
                  #{order._id.slice(-8)}
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-muted-foreground">
                  {formatDate(order.createdAt)}
                </td>
                <td className="whitespace-nowrap px-5 py-3.5">
                  <Badge variant={getOrderStatusVariant(order.status)}>
                    <span className="capitalize">
                      {statusLabel(order.status)}
                    </span>
                  </Badge>
                </td>
                <td className="whitespace-nowrap px-5 py-3.5">
                  <div className="flex flex-col items-start gap-2">
                    <Badge
                      variant={
                        order.paymentStatus === "failed"
                          ? "destructive"
                          : order.paymentStatus === "paid"
                            ? "default"
                            : "outline"
                      }
                    >
                      <span className="capitalize">{order.paymentStatus}</span>
                    </Badge>
                    <PaymentNowButton order={order} />
                  </div>
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums text-foreground">
                  {formatCurrency(order.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-border/70 bg-background/40 px-5 py-3.5">
          <p
            className="text-sm text-muted-foreground tabular-nums"
            aria-live="polite"
          >
            Page {data.pagination.page} of {data.pagination.totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={data.pagination.page <= 1}
              onClick={() => onPageChange(data.pagination.page - 1)}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={data.pagination.page >= data.pagination.totalPages}
              onClick={() => onPageChange(data.pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function CustomerDashboardPage() {
  const [page, setPage] = useState(1);
  const [dashboard, setDashboard] = useState<DashboardState>({
    status: "loading",
  });

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(page),
      limit: String(ORDERS_PER_PAGE),
    });

    api
      .get<CustomerDashboardResponse>(
        `/api/dashboard/customer/overview?${params.toString()}`,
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
              "Unable to load your customer dashboard.",
            ),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [page]);

  const changePage = (nextPage: number) => {
    setPage(nextPage);
    setDashboard({ status: "loading" });
  };

  if (dashboard.status === "loading") {
    return <DashboardLoading />;
  }

  if (dashboard.status === "error") {
    return <DashboardError message={dashboard.message} />;
  }

  const { data } = dashboard;

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Your account
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Customer dashboard
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Track your orders and get back to the things you need.
        </p>
      </header>

      <section aria-label="Order overview">
        <div className="mb-4 flex items-center gap-2">
          <Package className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-foreground">
            Order overview
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <OverviewCard
            label="Total orders"
            value={formatNumber(data.overview.totalOrders)}
            detail="All orders on your account"
            icon={Package}
          />
          <OverviewCard
            label="Total spent"
            value={formatCurrency(data.overview.totalSpent)}
            detail="Paid, non-cancelled orders"
            icon={ShoppingBag}
          />
          <OverviewCard
            label="Pending payments"
            value={formatNumber(data.overview.pendingPayments)}
            detail="Non-cancelled orders awaiting payment"
            icon={Clock3}
          />
        </div>
      </section>

      <StatusSummary overview={data.overview} />

      <section aria-labelledby="quick-links-heading">
        <h2
          id="quick-links-heading"
          className="mb-4 font-display text-xl font-semibold text-foreground"
        >
          Quick links
        </h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <QuickLink
            href="/ai-assistant"
            label="AI grocery assistant"
            description="Get grocery and meal-planning help"
            icon={Sparkles}
          />
          <QuickLink
            href="/cart"
            label="Shopping cart"
            description="Review items in your cart"
            icon={ShoppingCart}
          />
          <QuickLink
            href="/account/orders"
            label="All orders"
            description="View order details and history"
            icon={Package}
          />
          <QuickLink
            href="/account/profile"
            label="Your profile"
            description="Update your account information"
            icon={UserRound}
          />
        </div>
      </section>

      <section aria-labelledby="recent-orders-heading">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="recent-orders-heading"
              className="font-display text-xl font-semibold text-foreground"
            >
              Recent orders
            </h2>
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">
              Showing the latest {data.recentOrders.length} of{" "}
              {formatNumber(data.pagination.total)} orders.
            </p>
          </div>
          <Link
            href="/account/orders"
            className="whitespace-nowrap text-sm font-semibold text-primary transition-colors hover:text-forest-900"
          >
            View all orders →
          </Link>
        </div>
        <RecentOrders data={data} onPageChange={changePage} />
      </section>
    </div>
  );
}
