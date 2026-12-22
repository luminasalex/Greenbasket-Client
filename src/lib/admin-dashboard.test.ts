import assert from "node:assert/strict";
import test from "node:test";
import {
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
