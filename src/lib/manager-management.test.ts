import assert from "node:assert/strict";
import test from "node:test";
import {
  EMPTY_MANAGER_ORDER_FILTERS,
  EMPTY_MANAGER_PRODUCT_FILTERS,
  availableManagerOrderActions,
  buildManagerOrdersUrl,
  buildManagerProductPayload,
  buildManagerProductsUrl,
  managerCategoryCatalogSchema,
  managerCategoryOptionsSchema,
  managerOrderActionUnavailableMessage,
  managerOrderRecordSchema,
  managerOrderProgress,
  managerProductFormSchema,
  managerProductRecordSchema,
  managerProductFormValues,
  managerProductFiltersSchema,
  managerProductsPageSchema,
  managerOrdersPageSchema,
  stockAdjustmentSchema,
} from "./manager-management.ts";

const productRecord = {
  _id: "a".repeat(24),
  name: "Apples",
  slug: "apples",
  price: 2.5,
  stock: 12,
  unit: "kg",
  fixedCategorySlug: "fruits",
  fixedSubcategorySlug: "fresh-fruits",
  storeId: "b".repeat(24),
  images: ["https://example.com/apples.jpg"],
  isActive: true,
  isFeatured: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const orderRecord = {
  _id: "c".repeat(24),
  userId: "d".repeat(24),
  storeId: "b".repeat(24),
  items: [
    {
      productId: "a".repeat(24),
      name: "Apples",
      slug: "apples",
      quantity: 2,
      price: 2.5,
      total: 5,
    },
  ],
  subtotal: 5,
  tax: 0,
  shippingFee: 0,
  discount: 0,
  total: 5,
  status: "confirmed",
  paymentStatus: "pending",
  paymentProvider: "cod",
  address: { city: "Dhaka" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
} as const;

test("builds validated own-store product filters and paginated URLs", () => {
  const filters = {
    ...EMPTY_MANAGER_PRODUCT_FILTERS,
    search: "  apples ",
    minPrice: "1.25",
    maxStock: "20",
    unit: "kg" as const,
    isActive: "true" as const,
  };
  const url = buildManagerProductsUrl(2, 10, filters);

  assert.equal(
    url,
    "/api/manager/products?page=2&limit=10&search=apples&minPrice=1.25&maxStock=20&unit=kg&isActive=true",
  );
  assert.equal(
    managerProductFiltersSchema.safeParse({
      ...filters,
      minPrice: "3.333",
    }).success,
    false,
  );
  assert.equal(
    managerProductFiltersSchema.safeParse({
      ...filters,
      minStock: "21",
      maxStock: "20",
    }).success,
    false,
  );
});

test("validates product API records and builds create/edit payloads safely", () => {
  const product = managerProductRecordSchema.parse(productRecord);
  assert.equal(
    managerProductsPageSchema.safeParse({
      products: [product],
      total: 1,
      page: 1,
      totalPages: 1,
    }).success,
    true,
  );

  const formValues = managerProductFormValues(product);
  const parsed = managerProductFormSchema.parse({
    ...formValues,
    name: "Fresh Apples",
    stock: "99",
  });
  const updatePayload = buildManagerProductPayload(parsed, true);
  const createPayload = buildManagerProductPayload(parsed, false);

  assert.equal(updatePayload.slug, "fresh-apples");
  assert.deepEqual(updatePayload.images, product.images);
  assert.deepEqual(createPayload.images, product.images);
  assert.equal("stock" in updatePayload, false);
  assert.equal(createPayload.stock, 99);
  assert.equal(
    managerProductFormSchema.safeParse({
      ...formValues,
      imageUrlsText: "javascript:alert(1)",
    }).success,
    false,
  );
  assert.equal(
    managerProductFormSchema.safeParse({
      ...formValues,
      imageUrlsText: "",
    }).success,
    false,
  );
  assert.equal(
    managerProductFormSchema.safeParse({
      ...formValues,
      imageUrlsText: Array.from(
        { length: 5 },
        (_, index) => `https://example.com/image-${index + 1}.jpg`,
      ).join("\n"),
    }).success,
    true,
  );
  assert.equal(
    managerProductFormSchema.safeParse({
      ...formValues,
      imageUrlsText: Array.from(
        { length: 6 },
        (_, index) => `https://example.com/image-${index + 1}.jpg`,
      ).join("\n"),
    }).success,
    false,
  );
  assert.equal(
    managerProductFormSchema.safeParse({
      ...formValues,
      categoryId: "not-an-object-id",
    }).success,
    false,
  );
});

test("validates store category options for the product selector", () => {
  assert.deepEqual(
    managerCategoryOptionsSchema.parse([
      { _id: "a".repeat(24), name: "Produce", slug: "produce" },
    ]),
    [{ _id: "a".repeat(24), name: "Produce", slug: "produce" }],
  );
  assert.deepEqual(
    managerCategoryCatalogSchema.parse([
      { slug: "fresh-produce", name: "Fresh Produce" },
    ]),
    [{ slug: "fresh-produce", name: "Fresh Produce" }],
  );
  assert.equal(
    managerCategoryOptionsSchema.safeParse([
      { _id: "invalid", name: "Produce" },
    ]).success,
    false,
  );
});

test("validates stock adjustments and store-order response shapes", () => {
  assert.equal(stockAdjustmentSchema.parse("-4"), -4);
  assert.equal(stockAdjustmentSchema.safeParse("0").success, false);
  assert.equal(stockAdjustmentSchema.safeParse("1.5").success, false);
  assert.equal(
    managerOrdersPageSchema.safeParse({
      orders: [orderRecord],
      total: 1,
      page: 1,
      totalPages: 1,
    }).success,
    true,
  );
  assert.equal(
    managerOrderRecordSchema.safeParse({
      ...orderRecord,
      storeId: "not-an-object-id",
    }).success,
    false,
  );
});

test("builds order filters and exposes only valid next and cancellation actions", () => {
  assert.equal(
    buildManagerOrdersUrl(3, 10, {
      ...EMPTY_MANAGER_ORDER_FILTERS,
      orderId: "c".repeat(24),
      status: "confirmed",
      paymentStatus: "pending",
      paymentProvider: "cod",
    }),
    `/api/manager/orders?page=3&limit=10&orderId=${"c".repeat(24)}&status=confirmed&paymentStatus=pending&paymentProvider=cod`,
  );
  assert.deepEqual(availableManagerOrderActions(orderRecord), [
    "processing",
    "cancelled",
  ]);
  assert.deepEqual(
    availableManagerOrderActions({
      status: "pending",
      paymentStatus: "pending",
      paymentProvider: "cod",
    }),
    ["confirmed", "cancelled"],
  );
  assert.deepEqual(
    availableManagerOrderActions({
      status: "pending",
      paymentStatus: "paid",
      paymentProvider: "sslcommerz",
    }),
    ["confirmed"],
  );
  assert.deepEqual(
    availableManagerOrderActions({
      status: "ready_for_delivery",
      paymentStatus: "paid",
      paymentProvider: "sslcommerz",
    }),
    ["out_for_delivery"],
  );
  assert.deepEqual(
    availableManagerOrderActions({
      status: "out_for_delivery",
      paymentStatus: "pending",
      paymentProvider: "cod",
    }),
    ["delivered"],
  );
  assert.deepEqual(
    availableManagerOrderActions({
      status: "ready_for_delivery",
      paymentStatus: "paid",
      paymentProvider: "cod",
    }),
    ["out_for_delivery"],
  );
  assert.deepEqual(
    availableManagerOrderActions({
      status: "out_for_delivery",
      paymentStatus: "pending",
      paymentProvider: "sslcommerz",
    }),
    ["cancelled"],
  );
  assert.equal(
    managerOrderActionUnavailableMessage({
      status: "pending",
      paymentStatus: "pending",
      paymentProvider: "sslcommerz",
    }),
    "Complete online payment before advancing the order. Unpaid online orders are automatically cancelled after one hour.",
  );
  assert.deepEqual(
    availableManagerOrderActions({
      status: "delivered",
      paymentStatus: "paid",
      paymentProvider: "sslcommerz",
    }),
    [],
  );
  assert.equal(managerOrderProgress("delivered"), 5);
  assert.equal(managerOrderProgress("cancelled"), -1);
});
