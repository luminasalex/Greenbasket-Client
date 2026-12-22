"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Eye, RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  adminBooleanFilterSchema,
  adminPaymentProviderFilterSchema,
  adminPaymentStatusFilterSchema,
  adminPaymentRecordSchema,
  adminPaymentsPageSchema,
  adminRoleFilterSchema,
  adminUserRecordSchema,
  adminUsersPageSchema,
  buildAdminPaymentListUrl,
  buildAdminUserListUrl,
  type AdminApiPage,
  type AdminPaymentFilters,
  type AdminPaymentRecord,
  type AdminUserFilters,
  type AdminUserRecord,
} from "@/lib/admin-dashboard";

const PAGE_SIZE = 10;

type ResourceState<T> =
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; message: string };

type MutationFeedback = { kind: "success" | "error"; message: string } | null;

const initialUserFilters: AdminUserFilters = {
  role: "",
  isActive: "",
  isApproved: "",
};

const initialPaymentFilters: AdminPaymentFilters = {
  status: "",
  provider: "",
};

const SELECT_CLASS =
  "min-h-10 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(date);
}

function RequestError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {message}
      </span>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

function TableLoading({ columns }: { columns: number }) {
  return (
    <div className="space-y-4 p-4" role="status">
      <span className="sr-only">Loading records...</span>
      {Array.from({ length: 5 }, (_, row) => (
        <div key={row} className="flex gap-4">
          {Array.from({ length: columns }, (_, column) => (
            <Skeleton key={column} className="h-8 flex-1" />
          ))}
        </div>
      ))}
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

function ServerPagination<T>({
  data,
  onPageChange,
}: {
  data: AdminApiPage<T>;
  onPageChange: (page: number) => void;
}) {
  if (data.totalPages <= 1) return null;

  const start = (data.page - 1) * data.limit + 1;
  const end = Math.min(data.page * data.limit, data.total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
      <p className="text-sm text-slate-600" aria-live="polite">
        Showing {start}–{end} of {data.total} records · Page {data.page} of{" "}
        {data.totalPages}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={data.page <= 1}
          onClick={() => onPageChange(data.page - 1)}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={data.page >= data.totalPages}
          onClick={() => onPageChange(data.page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

function StatusBadge({ children }: { children: string }) {
  return (
    <Badge variant="outline" className="whitespace-nowrap">
      {children}
    </Badge>
  );
}

function UserList({
  state,
  adminProfileId,
  busyUserId,
  onApprove,
  onActivate,
  onPageChange,
}: {
  state: ResourceState<AdminApiPage<AdminUserRecord>>;
  adminProfileId?: string;
  busyUserId: string | null;
  onApprove: (user: AdminUserRecord) => void;
  onActivate: (user: AdminUserRecord) => void;
  onPageChange: (page: number) => void;
}) {
  if (state.status === "loading") return <TableLoading columns={6} />;
  if (state.status === "error") {
    return <EmptyTable message={state.message} />;
  }
  if (state.data.items.length === 0) {
    return <EmptyTable message="No users match the selected filters." />;
  }

  return (
    <>
      <div
        className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
        role="region"
        aria-label="Paginated admin user list"
        tabIndex={0}
      >
        <table className="w-full min-w-[68rem] text-left text-sm">
          <caption className="sr-only">
            User records with account and approval actions
          </caption>
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                User
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Role
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Account
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Approval
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Joined
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.data.items.map((user) => {
              const isBusy = busyUserId === user.id;
              const isSelf = adminProfileId === user.id;
              return (
                <tr key={user.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{user.name}</p>
                    <p className="mt-1 text-slate-600">{user.email}</p>
                    <p
                      className="mt-1 max-w-48 truncate text-xs text-slate-400"
                      title={user.id}
                    >
                      {user.id}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                    {user.role === "store_manager"
                      ? "Store manager"
                      : user.role === "admin"
                        ? "Admin"
                        : "Customer"}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge>
                      {user.isActive ? "Active" : "Inactive"}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge>
                      {user.isApproved ? "Approved" : "Pending"}
                    </StatusBadge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {formatDate(user.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex min-w-44 flex-wrap gap-2">
                      {user.role === "store_manager" && (
                        <Button
                          type="button"
                          size="sm"
                          variant={user.isApproved ? "outline" : "default"}
                          disabled={isBusy}
                          onClick={() => onApprove(user)}
                          aria-label={`${user.isApproved ? "Reject" : "Approve"} ${user.name}`}
                        >
                          {isBusy
                            ? "Saving..."
                            : user.isApproved
                              ? "Reject"
                              : "Approve"}
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isBusy || (isSelf && user.isActive)}
                        onClick={() => onActivate(user)}
                        aria-label={`${user.isActive ? "Deactivate" : "Activate"} ${user.name}`}
                        title={
                          isSelf && user.isActive
                            ? "You cannot deactivate your own account."
                            : undefined
                        }
                      >
                        {isBusy
                          ? "Saving..."
                          : user.isActive
                            ? "Deactivate"
                            : "Activate"}
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ServerPagination data={state.data} onPageChange={onPageChange} />
    </>
  );
}

function PaymentDetailsDialog({
  paymentId,
  onClose,
}: {
  paymentId: string | null;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<ResourceState<AdminPaymentRecord>>({
    status: "loading",
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!paymentId) return;
    let cancelled = false;

    api
      .get<unknown>(`/api/admin/payments/${encodeURIComponent(paymentId)}`, {
        cache: "no-store",
      })
      .then((response) => {
        const parsed = adminPaymentRecordSchema.parse(response);
        if (!cancelled) setDetail({ status: "success", data: parsed });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setDetail({
            status: "error",
            message: getApiErrorMessage(
              error,
              "Unable to load payment details.",
            ),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [attempt, paymentId]);

  const fields =
    detail.status === "success"
      ? [
          ["Payment ID", detail.data.id],
          ["Order ID", detail.data.orderId],
          ["Customer ID", detail.data.userId],
          ["Store ID", detail.data.storeId],
          ["Provider", detail.data.provider],
          ["Status", detail.data.status],
          [
            "Amount",
            `${detail.data.currency} ${detail.data.amount.toFixed(2)}`,
          ],
          [
            "Store amount",
            detail.data.storeAmount === undefined
              ? "Not provided"
              : `${detail.data.currency} ${detail.data.storeAmount.toFixed(2)}`,
          ],
          ["Transaction ID", detail.data.transactionId ?? "Not provided"],
          ["Card type", detail.data.cardType ?? "Not provided"],
          ["Card brand", detail.data.cardBrand ?? "Not provided"],
          ["Created", formatDate(detail.data.createdAt)],
          ["Updated", formatDate(detail.data.updatedAt)],
        ]
      : [];

  return (
    <Dialog
      open={paymentId !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Payment transaction details</DialogTitle>
          <DialogDescription>
            Read-only details from the authorized admin payment API.
          </DialogDescription>
        </DialogHeader>
        {detail.status === "loading" ? (
          <div className="space-y-3 py-3" role="status">
            <span className="sr-only">Loading payment details...</span>
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-5 w-full" />
            ))}
          </div>
        ) : detail.status === "error" ? (
          <RequestError
            message={detail.message}
            onRetry={() => {
              setDetail({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          />
        ) : (
          <dl className="divide-y divide-slate-100">
            {fields.map(([label, value]) => (
              <div
                key={label}
                className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
              >
                <dt className="shrink-0 text-sm text-slate-500">{label}</dt>
                <dd className="break-all text-sm font-medium text-slate-900 sm:text-right">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PaymentList({
  state,
  onPageChange,
  onView,
}: {
  state: ResourceState<AdminApiPage<AdminPaymentRecord>>;
  onPageChange: (page: number) => void;
  onView: (paymentId: string) => void;
}) {
  if (state.status === "loading") return <TableLoading columns={6} />;
  if (state.status === "error") {
    return <EmptyTable message={state.message} />;
  }
  if (state.data.items.length === 0) {
    return (
      <EmptyTable message="No payment transactions match the selected filters." />
    );
  }

  return (
    <>
      <div
        className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
        role="region"
        aria-label="Paginated payment transaction list"
        tabIndex={0}
      >
        <table className="w-full min-w-[60rem] text-left text-sm">
          <caption className="sr-only">
            Payment transaction records with detail actions
          </caption>
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Order / transaction
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Provider
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Created
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Amount
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Details
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.data.items.map((payment) => (
              <tr key={payment.id} className="align-top">
                <td className="px-4 py-3">
                  <p
                    className="max-w-56 truncate font-medium text-slate-900"
                    title={payment.orderId}
                  >
                    {payment.orderId}
                  </p>
                  <p
                    className="mt-1 max-w-56 truncate text-xs text-slate-500"
                    title={payment.transactionId}
                  >
                    {payment.transactionId ?? "No transaction ID"}
                  </p>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                  {payment.provider === "cod"
                    ? "Cash on delivery"
                    : "SSLCommerz"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge>{payment.status}</StatusBadge>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                  {formatDate(payment.createdAt)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums text-slate-900">
                  {formatCurrency(payment.amount)}
                </td>
                <td className="px-4 py-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onView(payment.id)}
                    aria-label={`View transaction details for ${payment.id}`}
                  >
                    <Eye aria-hidden="true" />
                    Details
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ServerPagination data={state.data} onPageChange={onPageChange} />
    </>
  );
}

export function AdminManagement({
  adminProfileId,
}: {
  adminProfileId?: string;
}) {
  const [userPage, setUserPage] = useState(1);
  const [userFilters, setUserFilters] =
    useState<AdminUserFilters>(initialUserFilters);
  const [users, setUsers] = useState<{
    queryKey: string;
    state: ResourceState<AdminApiPage<AdminUserRecord>>;
  } | null>(null);
  const [userRequestKey, setUserRequestKey] = useState(0);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [userFeedback, setUserFeedback] = useState<MutationFeedback>(null);

  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentFilters, setPaymentFilters] = useState<AdminPaymentFilters>(
    initialPaymentFilters,
  );
  const [payments, setPayments] = useState<{
    queryKey: string;
    state: ResourceState<AdminApiPage<AdminPaymentRecord>>;
  } | null>(null);
  const [paymentRequestKey, setPaymentRequestKey] = useState(0);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(
    null,
  );

  const userQueryKey = JSON.stringify({
    page: userPage,
    filters: userFilters,
    request: userRequestKey,
  });
  const paymentQueryKey = JSON.stringify({
    page: paymentPage,
    filters: paymentFilters,
    request: paymentRequestKey,
  });
  const userState: ResourceState<AdminApiPage<AdminUserRecord>> =
    users?.queryKey === userQueryKey ? users.state : { status: "loading" };
  const paymentState: ResourceState<AdminApiPage<AdminPaymentRecord>> =
    payments?.queryKey === paymentQueryKey
      ? payments.state
      : { status: "loading" };

  useEffect(() => {
    let cancelled = false;
    api
      .get<unknown>(buildAdminUserListUrl(userPage, PAGE_SIZE, userFilters), {
        cache: "no-store",
      })
      .then((response) => {
        const parsed = adminUsersPageSchema.parse(response);
        if (cancelled) return;
        if (parsed.totalPages > 0 && userPage > parsed.totalPages) {
          setUserPage(parsed.totalPages);
          return;
        }
        setUsers({
          queryKey: userQueryKey,
          state: { status: "success", data: parsed },
        });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setUsers({
            queryKey: userQueryKey,
            state: {
              status: "error",
              message: getApiErrorMessage(error, "Unable to load users."),
            },
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [userFilters, userPage, userQueryKey]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<unknown>(
        buildAdminPaymentListUrl(paymentPage, PAGE_SIZE, paymentFilters),
        { cache: "no-store" },
      )
      .then((response) => {
        const parsed = adminPaymentsPageSchema.parse(response);
        if (cancelled) return;
        if (parsed.totalPages > 0 && paymentPage > parsed.totalPages) {
          setPaymentPage(parsed.totalPages);
          return;
        }
        setPayments({
          queryKey: paymentQueryKey,
          state: { status: "success", data: parsed },
        });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setPayments({
            queryKey: paymentQueryKey,
            state: {
              status: "error",
              message: getApiErrorMessage(error, "Unable to load payments."),
            },
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [paymentFilters, paymentPage, paymentQueryKey]);

  const mutateUser = async (
    user: AdminUserRecord,
    action: "approve" | "activate",
  ) => {
    setBusyUserId(user.id);
    setUserFeedback(null);
    try {
      if (action === "approve") {
        const response = await api.patch<unknown, { isApproved: boolean }>(
          `/api/admin/users/${encodeURIComponent(user.id)}/approve`,
          { isApproved: !user.isApproved },
        );
        adminUserRecordSchema.parse(response);
        setUserFeedback({
          kind: "success",
          message: `Manager ${user.isApproved ? "rejected" : "approved"} successfully.`,
        });
      } else {
        const response = await api.patch<unknown, { isActive: boolean }>(
          `/api/admin/users/${encodeURIComponent(user.id)}/activate`,
          { isActive: !user.isActive },
        );
        adminUserRecordSchema.parse(response);
        setUserFeedback({
          kind: "success",
          message: `User ${user.isActive ? "deactivated" : "activated"} successfully.`,
        });
      }
      setUserRequestKey((value) => value + 1);
    } catch (error) {
      setUserFeedback({
        kind: "error",
        message: getApiErrorMessage(error, "Unable to update this user."),
      });
    } finally {
      setBusyUserId(null);
    }
  };

  const updateUserFilter = <K extends keyof AdminUserFilters>(
    key: K,
    value: AdminUserFilters[K],
  ) => {
    setUserFilters((current) => ({ ...current, [key]: value }));
    setUserPage(1);
  };

  const updatePaymentFilter = <K extends keyof AdminPaymentFilters>(
    key: K,
    value: AdminPaymentFilters[K],
  ) => {
    setPaymentFilters((current) => ({ ...current, [key]: value }));
    setPaymentPage(1);
  };

  return (
    <div className="space-y-8">
      <section aria-labelledby="admin-users-heading">
        <Card>
          <CardHeader>
            <CardTitle id="admin-users-heading" className="text-lg">
              Users
            </CardTitle>
            <CardDescription>
              Paginated user records with manager approval and account status
              controls. Changes are authorized by the server.
            </CardDescription>
            <div className="grid gap-3 pt-2 sm:grid-cols-3">
              <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                Role
                <select
                  className={SELECT_CLASS}
                  value={userFilters.role}
                  onChange={(event) => {
                    const parsed = adminRoleFilterSchema.safeParse(
                      event.currentTarget.value,
                    );
                    if (parsed.success) updateUserFilter("role", parsed.data);
                  }}
                >
                  <option value="">All roles</option>
                  <option value="customer">Customer</option>
                  <option value="store_manager">Store manager</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                Account status
                <select
                  className={SELECT_CLASS}
                  value={userFilters.isActive}
                  onChange={(event) => {
                    const parsed = adminBooleanFilterSchema.safeParse(
                      event.currentTarget.value,
                    );
                    if (parsed.success)
                      updateUserFilter("isActive", parsed.data);
                  }}
                >
                  <option value="">All statuses</option>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                Approval status
                <select
                  className={SELECT_CLASS}
                  value={userFilters.isApproved}
                  onChange={(event) => {
                    const parsed = adminBooleanFilterSchema.safeParse(
                      event.currentTarget.value,
                    );
                    if (parsed.success)
                      updateUserFilter("isApproved", parsed.data);
                  }}
                >
                  <option value="">All approval states</option>
                  <option value="true">Approved</option>
                  <option value="false">Pending</option>
                </select>
              </label>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {userState.status === "error" ? (
              <RequestError
                message={userState.message}
                onRetry={() => setUserRequestKey((value) => value + 1)}
              />
            ) : (
              <UserList
                state={userState}
                adminProfileId={adminProfileId}
                busyUserId={busyUserId}
                onApprove={(user) => void mutateUser(user, "approve")}
                onActivate={(user) => void mutateUser(user, "activate")}
                onPageChange={setUserPage}
              />
            )}
            {userFeedback && (
              <p
                className={`border-t px-4 py-3 text-sm ${
                  userFeedback.kind === "error"
                    ? "border-red-100 bg-red-50 text-red-800"
                    : "border-emerald-100 bg-emerald-50 text-emerald-800"
                }`}
                role={userFeedback.kind === "error" ? "alert" : "status"}
                aria-live="polite"
              >
                {userFeedback.message}
              </p>
            )}
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="admin-payments-heading">
        <Card>
          <CardHeader>
            <CardTitle id="admin-payments-heading" className="text-lg">
              Payment transactions
            </CardTitle>
            <CardDescription>
              Paginated transaction records from the admin payment API. Select
              Details to load a transaction record.
            </CardDescription>
            <div className="grid gap-3 pt-2 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                Payment status
                <select
                  className={SELECT_CLASS}
                  value={paymentFilters.status}
                  onChange={(event) => {
                    const parsed = adminPaymentStatusFilterSchema.safeParse(
                      event.currentTarget.value,
                    );
                    if (parsed.success)
                      updatePaymentFilter("status", parsed.data);
                  }}
                >
                  <option value="">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
                Provider
                <select
                  className={SELECT_CLASS}
                  value={paymentFilters.provider}
                  onChange={(event) => {
                    const parsed = adminPaymentProviderFilterSchema.safeParse(
                      event.currentTarget.value,
                    );
                    if (parsed.success)
                      updatePaymentFilter("provider", parsed.data);
                  }}
                >
                  <option value="">All providers</option>
                  <option value="cod">Cash on delivery</option>
                  <option value="sslcommerz">SSLCommerz</option>
                </select>
              </label>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {paymentState.status === "error" ? (
              <RequestError
                message={paymentState.message}
                onRetry={() => setPaymentRequestKey((value) => value + 1)}
              />
            ) : (
              <PaymentList
                state={paymentState}
                onPageChange={setPaymentPage}
                onView={setSelectedPaymentId}
              />
            )}
          </CardContent>
        </Card>
      </section>

      <PaymentDetailsDialog
        key={selectedPaymentId}
        paymentId={selectedPaymentId}
        onClose={() => setSelectedPaymentId(null)}
      />
    </div>
  );
}
