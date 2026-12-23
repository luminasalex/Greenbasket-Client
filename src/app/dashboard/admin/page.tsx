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
    <Card>
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <p className="mt-2 break-words text-xl font-semibold tabular-nums text-slate-950 sm:text-2xl">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
        <span className="shrink-0 rounded-lg bg-emerald-50 p-3 text-emerald-700">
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
        <Card key={index}>
          <CardContent className="space-y-3 p-5">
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

function EmptyTable({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="px-4 py-10 text-center text-sm text-slate-500"
    >
      {message}
    </div>
  );
}

function TableLoading({ columns }: { columns: number }) {
  return (
    <div className="space-y-4 p-4" role="status">
      <span className="sr-only">Loading dashboard data...</span>
      {Array.from({ length: 4 }, (_, row) => (
        <div key={row} className="flex gap-4">
          {Array.from({ length: columns }, (_, column) => (
            <Skeleton key={column} className="h-8 flex-1" />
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
        className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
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
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Category
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Group
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Profiles
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginated.items.map((row) => (
              <tr key={`${row.category}-${row.label}`} className="bg-white">
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                  {row.category}
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {row.label}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-700">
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
      <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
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
        className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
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
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Breakdown
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Value
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Transactions
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Amount
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginated.items.map((row) => (
              <tr key={`${row.category}-${row.label}`} className="bg-white">
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                  {row.category}
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {row.label}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                  {formatNumber(row.count)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700">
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
      <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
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
    return <Skeleton className="h-16 w-full" />;
  }
  if (state.status === "error")
    return <ResourceError message={state.message} />;

  const pendingCount = state.data.pendingManagerApprovals;

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
      <p className="font-medium text-amber-950">
        {formatNumber(pendingCount)} manager
        {pendingCount === 1 ? "" : "s"} awaiting approval
      </p>
      <p className="mt-1 text-sm leading-6 text-amber-900">
        Review pending managers and use the approval actions in the user list
        below.
      </p>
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
      <dl className="divide-y divide-slate-100">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
          >
            <dt className="text-sm text-slate-500">{label}</dt>
            <dd className="break-all text-sm font-medium text-slate-900">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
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
      <header>
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Platform administration
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-950 sm:text-3xl">
          Admin dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Platform-wide operational summaries from the authorized dashboard
          APIs.
        </p>
      </header>

      <section aria-labelledby="platform-statistics-heading">
        <div className="mb-4 flex items-center gap-2">
          <Boxes className="h-5 w-5 text-emerald-700" aria-hidden="true" />
          <h2
            id="platform-statistics-heading"
            className="text-lg font-semibold text-slate-900"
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
          <Skeleton className="h-80 rounded-lg" />
          <Skeleton className="h-80 rounded-lg" />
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
          <Card>
            <CardHeader>
              <CardTitle id="users-heading" className="text-lg">
                User role and status summary
              </CardTitle>
              <CardDescription>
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
          <Card>
            <CardHeader>
              <CardTitle id="payments-heading" className="text-lg">
                Payment transaction summary
              </CardTitle>
              <CardDescription>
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
        <section aria-labelledby="approvals-heading">
          <Card>
            <CardHeader>
              <CardTitle id="approvals-heading" className="text-lg">
                Store manager approvals
              </CardTitle>
              <CardDescription>
                Pending approval count reported by the admin user summary API.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ApprovalAvailability state={users} />
            </CardContent>
          </Card>
        </section>

        <section aria-labelledby="profile-heading">
          <Card>
            <CardHeader>
              <CardTitle id="profile-heading" className="text-lg">
                Admin profile
              </CardTitle>
              <CardDescription>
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
