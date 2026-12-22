export type ManagerOrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "ready_for_delivery"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export interface ManagerDashboardStats {
  storeId: string;
  storeName: string;
  products: {
    total: number;
    active: number;
    inactive: number;
    outOfStock: number;
    lowStock: number;
  };
  orders: {
    total: number;
    grossRevenue: number;
    paidRevenue: number;
    byStatus: Record<ManagerOrderStatus, number>;
  };
  payments: {
    totalTransactions: number;
    totalAmount: number;
    byStatus: Record<string, { count: number; amount: number }>;
    byProvider: Record<string, { count: number; amount: number }>;
  };
  dailySales: DailySalesPoint[];
}

export interface DailySalesPoint {
  date: string;
  orders: number;
  revenue: number;
}

export interface InventorySummaryRow {
  label: string;
  count: number;
}

export interface OrderSummaryRow {
  status: ManagerOrderStatus;
  count: number;
}

export interface PaginatedManagerRows<T> {
  items: T[];
  page: number;
  totalPages: number;
}

const ORDER_STATUSES: ManagerOrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "ready_for_delivery",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export function buildInventorySummaryRows(
  products: ManagerDashboardStats["products"],
): InventorySummaryRow[] {
  if (products.total === 0) return [];

  return [
    { label: "Total products", count: products.total },
    { label: "Active", count: products.active },
    { label: "Inactive", count: products.inactive },
    { label: "Out of stock", count: products.outOfStock },
    { label: "Low stock", count: products.lowStock },
  ];
}

export function buildOrderSummaryRows(
  orders: ManagerDashboardStats["orders"],
): OrderSummaryRow[] {
  if (orders.total === 0) return [];

  return ORDER_STATUSES.map((status) => ({
    status,
    count: orders.byStatus[status],
  }));
}

export function paginateManagerRows<T>(
  rows: T[],
  requestedPage: number,
  pageSize: number,
): PaginatedManagerRows<T> {
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new Error("Page size must be a positive integer.");
  }

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(
    Math.max(1, Number.isInteger(requestedPage) ? requestedPage : 1),
    totalPages,
  );
  const start = (page - 1) * pageSize;

  return {
    items: rows.slice(start, start + pageSize),
    page,
    totalPages,
  };
}
