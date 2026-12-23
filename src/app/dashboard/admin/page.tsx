"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Boxes,
  CreditCard,
  Package,
  RefreshCw,
  ShoppingCart,
  Store,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatCurrency, getApiErrorMessage } from "@/lib/cart-checkout";
import { AdminAggregateCharts } from "./admin-charts";
import { AdminManagement } from "./admin-management";
import { BannerManagement } from "./banner-management";
import {
  buildPaymentSummaryRows,
  buildUserSummaryRows,
  paginateRows,
  type AdminDashboardIdentity,
  type PaymentSummary,
  type PlatformStats,
  type UserCounts,
} from "@/lib/admin-dashboard";

type ResourceState<T> =
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; message: string };

const PAGE_SIZE = 5;

const ROLE_LABELS = {
  customer: "Customer",
  store_manager: "Store manager",
  admin: "Admin",
} as const;

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function ResourceError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50/90 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
        {message}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => window.location.reload()}
        className="border-red-200 bg-white text-red-800 hover:bg-red-50"
      >
        <RefreshCw aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Store;
}) {
  return (
    <Card className="border-slate-200/80 bg-white shadow-card transition-all duration-200 hover:border-panel-fresh/35 hover:shadow-card-hover">
      <CardContent className="flex items-start justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-0">
          <p className="text-sm font-medium text-panel-gray">{label}</p>
          <p className="mt-2.5 break-words font-display text-2xl font-semibold tabular-nums tracking-tight text-slate-950 sm:text-[1.75rem]">
            {value}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-panel-gray">
            {detail}
          </p>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-panel-forest/8 text-panel-forest ring-1 ring-panel-forest/15">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </CardContent>
    </Card>
  );
}

function LoadingCards() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" role="status">
      <span className="sr-only">Loading platform statistics...</span>
      {Array.from({ length: 4 }, (_, index) => (
        <Card key={index} className="border-slate-200/80 bg-white shadow-card">
          <CardContent className="space-y-3 p-5 sm:p-6">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-3 w-36" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function TablePagination({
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
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-panel-canvas/40 px-4 py-3 sm:px-5">
      <p className="text-sm tabular-nums text-panel-gray" aria-live="polite">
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

function EmptyTable({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="px-6 py-12 text-center text-sm text-panel-gray"
    >
      {message}
    </div>
  );
}

function TableLoading({ columns }: { columns: number }) {
  return (
    <div className="space-y-4 p-5" role="status">
      <span className="sr-only">Loading dashboard data...</span>
      {Array.from({ length: 4 }, (_, row) => (
        <div key={row} className="flex gap-4">
          {Array.from({ length: columns }, (_, column) => (
            <Skeleton key={column} className="h-8 flex-1 rounded-md" />
          ))}
        </div>
      ))}
    </div>
  );
}

function UserSummaryTable({
  state,
  page,
  onPageChange,
}: {
  state: ResourceState<UserCounts>;
  page: number;
  onPageChange: (page: number) => void;
}) {
  if (state.status === "loading") return <TableLoading columns={3} />;
  if (state.status === "error")
    return <ResourceError message={state.message} />;

  const rows = buildUserSummaryRows(state.data);
  const paginated = paginateRows(rows, page, PAGE_SIZE);

  if (rows.length === 0) {
    return <EmptyTable message="No user profiles are available yet." />;
  }

  return (
    <>
      <div
        className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-panel-forest"
        role="region"
        aria-label="User role and status summary table"
        tabIndex={0}
      >
        <table
          className="w-full min-w-[36rem] text-left text-sm"
          aria-describedby="user-summary-note"
        >
          <caption className="sr-only">
            Profile counts grouped by role, account status, and approval status
          </caption>
          <thead className="border-y border-slate-100 bg-panel-canvas/90 text-[11px] uppercase tracking-wider text-panel-gray">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">
                Category
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Group
              </th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">
                Profiles
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginated.items.map((row) => (
              <tr
                key={`${row.category}-${row.label}`}
                className="bg-white transition-colors hover:bg-panel-canvas/60"
              >
                <td className="whitespace-nowrap px-5 py-3.5 text-panel-gray">
                  {row.category}
                </td>
                <td className="px-5 py-3.5 font-medium text-slate-900">
                  {row.label}
                </td>
                <td className="px-5 py-3.5 text-right font-medium tabular-nums text-slate-800">
                  {formatNumber(row.count)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <TablePagination
        page={paginated.page}
        totalPages={paginated.totalPages}
        onPageChange={onPageChange}
      />
      <p className="border-t border-slate-100 bg-panel-canvas/40 px-5 py-3 text-xs text-panel-gray">
        <span id="user-summary-note">
          This section shows role and status totals. Paginated user records and
          account actions are available below.
        </span>
      </p>
    </>
  );
}

function PaymentSummaryTable({
  state,
  page,
  onPageChange,
}: {
  state: ResourceState<PaymentSummary>;
  page: number;
  onPageChange: (page: number) => void;
}) {
  if (state.status === "loading") return <TableLoading columns={4} />;
  if (state.status === "error")
    return <ResourceError message={state.message} />;

  const rows = buildPaymentSummaryRows(state.data);
  const paginated = paginateRows(rows, page, PAGE_SIZE);

  if (rows.length === 0) {
    return <EmptyTable message="No payment transactions are recorded yet." />;
  }

  return (
    <>
      <div
        className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-panel-forest"
        role="region"
        aria-label="Payment summary table"
        tabIndex={0}
      >
        <table
          className="w-full min-w-[36rem] text-left text-sm"
          aria-describedby="payment-summary-note"
        >
          <caption className="sr-only">
            Payment transaction totals grouped by status and provider
          </caption>
          <thead className="border-y border-slate-100 bg-panel-canvas/90 text-[11px] uppercase tracking-wider text-panel-gray">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">
                Breakdown
              </th>
              <th scope="col" className="px-5 py-3 font-semibold">
                Value
              </th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">
                Transactions
              </th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">
                Amount
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginated.items.map((row) => (
              <tr
                key={`${row.category}-${row.label}`}
                className="bg-white transition-colors hover:bg-panel-canvas/60"
              >
                <td className="whitespace-nowrap px-5 py-3.5 text-panel-gray">
                  {row.category}
                </td>
                <td className="px-5 py-3.5 font-medium text-slate-900">
                  {row.label}
                </td>
                <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">
                  {formatNumber(row.count)}
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium tabular-nums text-slate-900">
                  {formatCurrency(row.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <TablePagination
        page={paginated.page}
        totalPages={paginated.totalPages}
        onPageChange={onPageChange}
      />
      <p className="border-t border-slate-100 bg-panel-canvas/40 px-5 py-3 text-xs text-panel-gray">
        <span id="payment-summary-note">
          These are status/provider aggregates. Individual transaction records
          are available in the transaction list below.
        </span>
      </p>
    </>
  );
}

function ApprovalAvailability({ state }: { state: ResourceState<UserCounts> }) {
  if (state.status === "loading") {
    return <Skeleton className="h-20 w-full rounded-xl" />;
  }
  if (state.status === "error")
    return <ResourceError message={state.message} />;

  const pendingCount = state.data.pendingManagerApprovals;

  return (
    <div className="rounded-xl border border-amber-200/80 bg-amber-50/80 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
            Pending queue
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-amber-950">
            {formatNumber(pendingCount)} manager
            {pendingCount === 1 ? "" : "s"} awaiting approval
          </p>
          <p className="mt-1.5 text-sm leading-6 text-amber-900/90">
            Review pending managers and use the approval actions in the user list
            below.
          </p>
        </div>
        <span className="shrink-0 rounded-xl bg-amber-100 px-3 py-2 text-lg font-bold tabular-nums text-amber-900">
          {formatNumber(pendingCount)}
        </span>
      </div>
    </div>
  );
}

function AdminProfile({
  state,
}: {
  state: ResourceState<AdminDashboardIdentity>;
}) {
  if (state.status === "loading") {
    return (
      <div className="space-y-3 px-6 pb-6" role="status">
        <span className="sr-only">Loading admin profile...</span>
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-4 w-36" />
      </div>
    );
  }
  if (state.status === "error")
    return <ResourceError message={state.message} />;

  const profile = state.data;
  const rows = [
    ["Profile ID", profile.id],
    ["Role", ROLE_LABELS[profile.role]],
    ["Account status", profile.isActive ? "Active" : "Inactive"],
    ["Approval status", profile.isApproved ? "Approved" : "Pending"],
  ] as const;

  return (
    <div className="px-6 pb-6">
      <dl className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-panel-canvas/50 px-4">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <dt className="text-sm text-panel-gray">{label}</dt>
            <dd className="break-all text-sm font-semibold text-slate-900">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs leading-5 text-panel-gray">
        The authenticated dashboard identity endpoint does not include profile
        name or email.
      </p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<ResourceState<PlatformStats>>({
    status: "loading",
  });
  const [users, setUsers] = useState<ResourceState<UserCounts>>({
    status: "loading",
  });
  const [payments, setPayments] = useState<ResourceState<PaymentSummary>>({
    status: "loading",
  });
  const [profile, setProfile] = useState<ResourceState<AdminDashboardIdentity>>(
    { status: "loading" },
  );
  const [userPage, setUserPage] = useState(1);
  const [paymentPage, setPaymentPage] = useState(1);

  useEffect(() => {
    let cancelled = false;

    const load = <T,>(
      path: string,
      fallback: string,
      setState: (state: ResourceState<T>) => void,
    ) => {
      api
        .get<T>(path, { cache: "no-store" })
        .then((data) => {
          if (!cancelled) setState({ status: "success", data });
        })
        .catch((error: unknown) => {
          if (!cancelled) {
            setState({
              status: "error",
              message: getApiErrorMessage(error, fallback),
            });
          }
        });
    };

    load(
      "/api/dashboard/admin/stats",
      "Unable to load platform statistics.",
      setStats,
    );
    load(
      "/api/dashboard/admin/users",
      "Unable to load user summary.",
      setUsers,
    );
    load(
      "/api/dashboard/admin/payments",
      "Unable to load payment summary.",
      setPayments,
    );
    load("/api/dashboard/me", "Unable to load your admin profile.", setProfile);

    return () => {
      cancelled = true;
    };
  }, []);

  const userCounts = users.status === "success" ? users.data : null;
  const paymentSummary = payments.status === "success" ? payments.data : null;
  const userRows = useMemo(
    () => (userCounts ? buildUserSummaryRows(userCounts) : []),
    [userCounts],
  );
  const paymentRows = useMemo(
    () => (paymentSummary ? buildPaymentSummaryRows(paymentSummary) : []),
    [paymentSummary],
  );
  const userPagination = paginateRows(userRows, userPage, PAGE_SIZE);
  const paymentPagination = paginateRows(paymentRows, paymentPage, PAGE_SIZE);

  return (
    <div className="space-y-8">
      <header
        id="overview"
        className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7"
      >
        <p className="text-xs font-semibold uppercase tracking-widest text-panel-fresh">
          Platform administration
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
          Admin dashboard
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-panel-gray">
          Platform-wide operational summaries from the authorized dashboard
          APIs.
        </p>
      </header>

      <section aria-labelledby="platform-statistics-heading">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-panel-forest/10 text-panel-forest">
            <Boxes className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2
            id="platform-statistics-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Platform statistics
          </h2>
        </div>
        {stats.status === "loading" ? (
          <LoadingCards />
        ) : stats.status === "error" ? (
          <ResourceError message={stats.message} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Stores"
              value={formatNumber(stats.data.stores.total)}
              detail={`${formatNumber(stats.data.stores.active)} active · ${formatNumber(stats.data.stores.inactive)} inactive`}
              icon={Store}
            />
            <StatCard
              label="Products"
              value={formatNumber(stats.data.products.total)}
              detail={`${formatNumber(stats.data.products.active)} active · ${formatNumber(stats.data.products.outOfStock)} out of stock`}
              icon={Package}
            />
            <StatCard
              label="Orders"
              value={formatNumber(stats.data.orders.total)}
              detail={`${formatCurrency(stats.data.orders.paidRevenue)} paid revenue`}
              icon={ShoppingCart}
            />
            <StatCard
              label="Gross order revenue"
              value={formatCurrency(stats.data.orders.grossRevenue)}
              detail={`${formatCurrency(stats.data.orders.paidRevenue)} paid`}
              icon={CreditCard}
            />
          </div>
        )}
      </section>

      {stats.status === "success" ? (
        <AdminAggregateCharts stats={stats.data} />
      ) : stats.status === "loading" ? (
        <div className="grid gap-6 xl:grid-cols-2" role="status">
          <span className="sr-only">Loading platform charts...</span>
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : null}

      <BannerManagement />

      <AdminManagement
        adminProfileId={
          profile.status === "success" ? profile.data.id : undefined
        }
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <section aria-labelledby="users-heading">
          <Card className="overflow-hidden border-slate-200/80 shadow-sm">
            <CardHeader>
              <CardTitle id="users-heading" className="font-display text-lg">
                User role and status summary
              </CardTitle>
              <CardDescription className="text-panel-gray">
                Aggregate role and account totals from the platform statistics
                API.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <UserSummaryTable
                state={users}
                page={userPagination.page}
                onPageChange={setUserPage}
              />
            </CardContent>
          </Card>
        </section>

        <section aria-labelledby="payments-heading">
          <Card className="overflow-hidden border-slate-200/80 shadow-sm">
            <CardHeader>
              <CardTitle id="payments-heading" className="font-display text-lg">
                Payment transaction summary
              </CardTitle>
              <CardDescription className="text-panel-gray">
                Aggregate transaction counts grouped by status and provider.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <PaymentSummaryTable
                state={payments}
                page={paymentPagination.page}
                onPageChange={setPaymentPage}
              />
            </CardContent>
          </Card>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section
          id="approvals"
          aria-labelledby="approvals-heading"
          className="scroll-mt-24"
        >
          <Card className="h-full border-slate-200/80 shadow-sm">
            <CardHeader>
              <CardTitle id="approvals-heading" className="font-display text-lg">
                Store manager approvals
              </CardTitle>
              <CardDescription className="text-panel-gray">
                Pending approval count reported by the admin user summary API.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ApprovalAvailability state={users} />
            </CardContent>
          </Card>
        </section>

        <section
          id="admin-profile"
          aria-labelledby="profile-heading"
          className="scroll-mt-24"
        >
          <Card className="h-full border-slate-200/80 shadow-sm">
            <CardHeader>
              <CardTitle id="profile-heading" className="font-display text-lg">
                Admin profile
              </CardTitle>
              <CardDescription className="text-panel-gray">
                Verified profile details returned for the signed-in admin.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <AdminProfile state={profile} />
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
