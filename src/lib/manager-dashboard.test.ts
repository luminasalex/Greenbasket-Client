import assert from "node:assert/strict";
import test from "node:test";
import {
  buildInventorySummaryRows,
  buildOrderSummaryRows,
  paginateManagerRows,
  type ManagerDashboardStats,
} from "./manager-dashboard.ts";

const products: ManagerDashboardStats["products"] = {
  total: 6,
  active: 5,
  inactive: 1,
  outOfStock: 1,
  lowStock: 2,
};

const orders: ManagerDashboardStats["orders"] = {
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
};

test("builds inventory rows from store-scoped aggregate counts", () => {
  const rows = buildInventorySummaryRows(products);

  assert.equal(rows.length, 5);
  assert.deepEqual(
    rows.find((row) => row.label === "Low stock"),
    {
      label: "Low stock",
      count: 2,
    },
  );
  assert.deepEqual(buildInventorySummaryRows({ ...products, total: 0 }), []);
});

test("summarizes the supported store order statuses without creating order records", () => {
  const rows = buildOrderSummaryRows(orders);

  assert.equal(rows.length, 7);
  assert.deepEqual(
    rows.find((row) => row.status === "ready_for_delivery"),
    { status: "ready_for_delivery", count: 1 },
  );
  assert.deepEqual(
    rows.find((row) => row.status === "out_for_delivery"),
    { status: "out_for_delivery", count: 0 },
  );
  assert.deepEqual(buildOrderSummaryRows({ ...orders, total: 0 }), []);
});

test("paginates manager summary rows safely", () => {
  const rows = [1, 2, 3];

  assert.deepEqual(paginateManagerRows(rows, 1, 2), {
    items: [1, 2],
    page: 1,
    totalPages: 2,
  });
  assert.deepEqual(paginateManagerRows(rows, 4, 2), {
    items: [3],
    page: 2,
    totalPages: 2,
  });
  assert.throws(() => paginateManagerRows(rows, 1, 0), /positive integer/);
});
