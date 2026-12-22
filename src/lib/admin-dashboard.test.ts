import assert from "node:assert/strict";
import test from "node:test";
import {
  adminPaymentRecordSchema,
  adminPaymentsPageSchema,
  adminUserRecordSchema,
  adminUsersPageSchema,
  buildAdminPaymentListUrl,
  buildAdminUserListUrl,
  buildOrderStatusChartRows,
  buildPaymentProviderChartRows,
  buildPaymentSummaryRows,
  buildUserSummaryRows,
  paginateRows,
  type PaymentSummary,
  type UserCounts,
} from "./admin-dashboard.ts";

const userCounts: UserCounts = {
  total: 8,
  active: 6,
  inactive: 2,
  byRole: { customer: 5, store_manager: 2, admin: 1 },
  pendingManagerApprovals: 1,
};

const paymentSummary: PaymentSummary = {
  totalTransactions: 3,
  totalAmount: 125,
  byStatus: {
    pending: { count: 1, amount: 25 },
    paid: { count: 1, amount: 50 },
    failed: { count: 1, amount: 50 },
    refunded: { count: 0, amount: 0 },
  },
  byProvider: {
    cod: { count: 2, amount: 75 },
    sslcommerz: { count: 1, amount: 50 },
  },
};

test("builds user role and status rows from the authorized aggregate response", () => {
  const rows = buildUserSummaryRows(userCounts);

  assert.equal(rows.length, 6);
  assert.deepEqual(
    rows.find((row) => row.label === "Store managers"),
    { category: "Role", label: "Store managers", count: 2 },
  );
  assert.deepEqual(
    rows.find((row) => row.label === "Pending manager approvals"),
    {
      category: "Approval status",
      label: "Pending manager approvals",
      count: 1,
    },
  );
  assert.deepEqual(buildUserSummaryRows({ ...userCounts, total: 0 }), []);
});

test("builds payment summary rows without treating aggregate groups as individual records", () => {
  const rows = buildPaymentSummaryRows(paymentSummary);

  assert.equal(rows.length, 6);
  assert.deepEqual(rows[0], {
    category: "Status",
    label: "Pending",
    count: 1,
    amount: 25,
  });
  assert.deepEqual(rows[5], {
    category: "Provider",
    label: "SSLCommerz",
    count: 1,
    amount: 50,
  });
  assert.deepEqual(
    buildPaymentSummaryRows({ ...paymentSummary, totalTransactions: 0 }),
    [],
  );
});

test("builds admin bar and pie chart rows from existing aggregate data", () => {
  const orderRows = buildOrderStatusChartRows({
    total: 3,
    grossRevenue: 95,
    paidRevenue: 50,
    byStatus: {
      pending: 1,
      confirmed: 0,
      processing: 0,
      ready_for_delivery: 1,
      out_for_delivery: 0,
      delivered: 1,
      cancelled: 0,
    },
  });
  const providerRows = buildPaymentProviderChartRows(paymentSummary);

  assert.equal(orderRows.length, 7);
  assert.deepEqual(orderRows[0], {
    label: "Pending",
    count: 1,
    color: "#f59e0b",
  });
  assert.deepEqual(providerRows, [
    { label: "Cash on delivery", count: 2, color: "#059669" },
    { label: "SSLCommerz", count: 1, color: "#0ea5e9" },
  ]);
  assert.deepEqual(
    buildOrderStatusChartRows({
      total: 0,
      grossRevenue: 0,
      paidRevenue: 0,
      byStatus: {
        pending: 0,
        confirmed: 0,
        processing: 0,
        ready_for_delivery: 0,
        out_for_delivery: 0,
        delivered: 0,
        cancelled: 0,
      },
    }),
    [],
  );
  assert.deepEqual(
    buildPaymentProviderChartRows({ ...paymentSummary, totalTransactions: 0 }),
    [],
  );
});

test("builds safe filter URLs and validates admin API response records", () => {
  const userUrl = buildAdminUserListUrl(2, 10, {
    role: "store_manager",
    isActive: "true",
    isApproved: "false",
  });
  const userParams = new URL(userUrl, "https://example.test").searchParams;
  assert.equal(userParams.get("page"), "2");
  assert.equal(userParams.get("limit"), "10");
  assert.equal(userParams.get("role"), "store_manager");
  assert.equal(userParams.get("isActive"), "true");
  assert.equal(userParams.get("isApproved"), "false");

  const paymentUrl = buildAdminPaymentListUrl(1, 10, {
    status: "pending",
    provider: "cod",
  });
  const paymentParams = new URL(paymentUrl, "https://example.test")
    .searchParams;
  assert.equal(paymentParams.get("status"), "pending");
  assert.equal(paymentParams.get("provider"), "cod");

  const userRecord = {
    id: "profile-id",
    email: "manager@example.com",
    name: "Manager",
    role: "store_manager",
    isActive: true,
    isApproved: false,
    createdAt: "2026-12-22T00:00:00.000Z",
    updatedAt: "2026-12-22T00:00:00.000Z",
  };
  assert.equal(adminUserRecordSchema.safeParse(userRecord).success, true);
  assert.equal(
    adminUserRecordSchema.safeParse({ ...userRecord, role: "root" }).success,
    false,
  );
  assert.equal(
    adminUsersPageSchema.safeParse({
      items: [userRecord],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    }).success,
    true,
  );

  const paymentRecord = {
    id: "payment-id",
    orderId: "order-id",
    userId: "user-id",
    storeId: "store-id",
    amount: 25,
    currency: "USD",
    status: "pending",
    provider: "cod",
    createdAt: "2026-12-22T00:00:00.000Z",
    updatedAt: "2026-12-22T00:00:00.000Z",
  };
  assert.equal(adminPaymentRecordSchema.safeParse(paymentRecord).success, true);
  assert.equal(
    adminPaymentsPageSchema.safeParse({
      items: [paymentRecord],
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    }).success,
    true,
  );
});

test("paginates aggregate rows and clamps pages to available content", () => {
  const rows = [1, 2, 3, 4, 5, 6];

  assert.deepEqual(paginateRows(rows, 1, 5), {
    items: [1, 2, 3, 4, 5],
    page: 1,
    totalPages: 2,
  });
  assert.deepEqual(paginateRows(rows, 9, 5), {
    items: [6],
    page: 2,
    totalPages: 2,
  });
  assert.deepEqual(paginateRows([], 1, 5), {
    items: [],
    page: 1,
    totalPages: 1,
  });
  assert.throws(() => paginateRows(rows, 1, 0), /positive integer/);
});
