export type AdminRole = "customer" | "store_manager" | "admin";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type PaymentProvider = "cod" | "sslcommerz";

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
    byStatus: Record<string, number>;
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
