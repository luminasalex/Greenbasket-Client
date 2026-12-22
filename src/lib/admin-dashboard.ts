import { z } from "zod";

export type AdminRole = "customer" | "store_manager" | "admin";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type PaymentProvider = "cod" | "sslcommerz";
export type AdminOrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "ready_for_delivery"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export const adminUserRecordSchema = z
  .object({
    id: z.string().min(1),
    email: z.string().email(),
    name: z.string(),
    role: z.enum(["customer", "store_manager", "admin"]),
    isActive: z.boolean(),
    isApproved: z.boolean(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
    approvedAt: z.string().min(1).optional(),
  })
  .strict();

export type AdminUserRecord = z.infer<typeof adminUserRecordSchema>;

export const adminPaymentRecordSchema = z
  .object({
    id: z.string().min(1),
    orderId: z.string().min(1),
    userId: z.string().min(1),
    storeId: z.string().min(1),
    amount: z.number().finite().nonnegative(),
    currency: z.string().min(1),
    status: z.enum(["pending", "paid", "failed", "refunded"]),
    provider: z.enum(["cod", "sslcommerz"]),
    transactionId: z.string().optional(),
    cardType: z.string().optional(),
    cardBrand: z.string().optional(),
    storeAmount: z.number().finite().nonnegative().optional(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .strict();

export type AdminPaymentRecord = z.infer<typeof adminPaymentRecordSchema>;

const adminApiPageFields = {
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
};

export const adminUsersPageSchema = z
  .object({ ...adminApiPageFields, items: z.array(adminUserRecordSchema) })
  .strict();
export const adminPaymentsPageSchema = z
  .object({ ...adminApiPageFields, items: z.array(adminPaymentRecordSchema) })
  .strict();

export const adminRoleFilterSchema = z.enum([
  "",
  "customer",
  "store_manager",
  "admin",
]);
export const adminBooleanFilterSchema = z.enum(["", "true", "false"]);
export const adminPaymentStatusFilterSchema = z.enum([
  "",
  "pending",
  "paid",
  "failed",
  "refunded",
]);
export const adminPaymentProviderFilterSchema = z.enum([
  "",
  "cod",
  "sslcommerz",
]);

export interface AdminApiPage<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminUserFilters {
  role: z.infer<typeof adminRoleFilterSchema>;
  isActive: "" | "true" | "false";
  isApproved: "" | "true" | "false";
}

export interface AdminPaymentFilters {
  status: z.infer<typeof adminPaymentStatusFilterSchema>;
  provider: z.infer<typeof adminPaymentProviderFilterSchema>;
}

export function buildAdminUserListUrl(
  page: number,
  limit: number,
  filters: AdminUserFilters,
): string {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (filters.role) params.set("role", filters.role);
  if (filters.isActive) params.set("isActive", filters.isActive);
  if (filters.isApproved) params.set("isApproved", filters.isApproved);
  return `/api/admin/users?${params.toString()}`;
}

export function buildAdminPaymentListUrl(
  page: number,
  limit: number,
  filters: AdminPaymentFilters,
): string {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (filters.status) params.set("status", filters.status);
  if (filters.provider) params.set("provider", filters.provider);
  return `/api/admin/payments?${params.toString()}`;
}

export interface UserCounts {
  total: number;
  active: number;
  inactive: number;
  byRole: Record<AdminRole, number>;
  pendingManagerApprovals: number;
}

export interface PaymentBucket {
  count: number;
  amount: number;
}

export interface PaymentSummary {
  totalTransactions: number;
  totalAmount: number;
  byStatus: Record<PaymentStatus, PaymentBucket>;
  byProvider: Record<PaymentProvider, PaymentBucket>;
}

export interface PlatformStats {
  stores: {
    total: number;
    active: number;
    inactive: number;
  };
  products: {
    total: number;
    active: number;
    inactive: number;
    outOfStock: number;
  };
  orders: {
    total: number;
    grossRevenue: number;
    paidRevenue: number;
    byStatus: Record<AdminOrderStatus, number>;
  };
  users: UserCounts;
  payments: PaymentSummary;
}

export interface AdminDashboardIdentity {
  id: string;
  role: AdminRole;
  isApproved: boolean;
  isActive: boolean;
}

export interface UserSummaryRow {
  category: "Role" | "Account status" | "Approval status";
  label: string;
  count: number;
}

export interface PaymentSummaryRow {
  category: "Status" | "Provider";
  label: string;
  count: number;
  amount: number;
}

export interface OrderStatusChartRow {
  label: string;
  count: number;
  color: string;
}

export interface PaymentProviderChartRow {
  label: string;
  count: number;
  color: string;
}

export interface PaginatedRows<T> {
  items: T[];
  page: number;
  totalPages: number;
}

export function buildUserSummaryRows(counts: UserCounts): UserSummaryRow[] {
  if (counts.total === 0) return [];

  return [
    { category: "Role", label: "Customers", count: counts.byRole.customer },
    {
      category: "Role",
      label: "Store managers",
      count: counts.byRole.store_manager,
    },
    { category: "Role", label: "Admins", count: counts.byRole.admin },
    { category: "Account status", label: "Active", count: counts.active },
    { category: "Account status", label: "Inactive", count: counts.inactive },
    {
      category: "Approval status",
      label: "Pending manager approvals",
      count: counts.pendingManagerApprovals,
    },
  ];
}

export function buildPaymentSummaryRows(
  summary: PaymentSummary,
): PaymentSummaryRow[] {
  if (summary.totalTransactions === 0) return [];

  return [
    ...(["pending", "paid", "failed", "refunded"] as const).map((status) => ({
      category: "Status" as const,
      label: status.charAt(0).toUpperCase() + status.slice(1),
      count: summary.byStatus[status].count,
      amount: summary.byStatus[status].amount,
    })),
    ...(["cod", "sslcommerz"] as const).map((provider) => ({
      category: "Provider" as const,
      label: provider === "cod" ? "Cash on delivery" : "SSLCommerz",
      count: summary.byProvider[provider].count,
      amount: summary.byProvider[provider].amount,
    })),
  ];
}

export function buildOrderStatusChartRows(
  orders: PlatformStats["orders"],
): OrderStatusChartRow[] {
  if (orders.total === 0) return [];

  const statuses: Array<{
    status: AdminOrderStatus;
    label: string;
    color: string;
  }> = [
    { status: "pending", label: "Pending", color: "#f59e0b" },
    { status: "confirmed", label: "Confirmed", color: "#0ea5e9" },
    { status: "processing", label: "Processing", color: "#6366f1" },
    {
      status: "ready_for_delivery",
      label: "Ready for delivery",
      color: "#8b5cf6",
    },
    {
      status: "out_for_delivery",
      label: "Out for delivery",
      color: "#d946ef",
    },
    { status: "delivered", label: "Delivered", color: "#059669" },
    { status: "cancelled", label: "Cancelled", color: "#64748b" },
  ];

  return statuses.map(({ status, label, color }) => ({
    label,
    count: orders.byStatus[status],
    color,
  }));
}

export function buildPaymentProviderChartRows(
  summary: PaymentSummary,
): PaymentProviderChartRow[] {
  if (summary.totalTransactions === 0) return [];

  return [
    {
      label: "Cash on delivery",
      count: summary.byProvider.cod.count,
      color: "#059669",
    },
    {
      label: "SSLCommerz",
      count: summary.byProvider.sslcommerz.count,
      color: "#0ea5e9",
    },
  ];
}

export function paginateRows<T>(
  rows: T[],
  requestedPage: number,
  pageSize: number,
): PaginatedRows<T> {
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new Error("Page size must be a positive integer.");
  }

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Number.isInteger(requestedPage) ? requestedPage : 1;
  const page = Math.min(Math.max(1, safePage), totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: rows.slice(start, start + pageSize),
    page,
    totalPages,
  };
}
