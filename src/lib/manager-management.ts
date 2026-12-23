import { z } from "zod";
import {
  EMPTY_PRODUCT_FORM,
  PRODUCT_UNITS,
  isValidMoney,
  parseImageUrlsText,
  productFormSchema,
  slugifyProductName,
  type ProductFormValues,
} from "./product-management-schema.ts";
import { isHttpImageUrl } from "./image-url.ts";
import type { ManagerOrderStatus } from "./manager-dashboard.ts";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i);
const moneySchema = z.number().finite().nonnegative();

export const managerOrderStatusSchema = z.enum([
  "pending",
  "confirmed",
  "processing",
  "ready_for_delivery",
  "out_for_delivery",
  "delivered",
  "cancelled",
]);

export const managerProductRecordSchema = z
  .object({
    _id: objectIdSchema,
    name: z.string().min(1),
    slug: z.string().min(1),
    description: z.string().optional(),
    price: moneySchema,
    comparePrice: moneySchema.optional(),
    discountPrice: moneySchema.optional(),
    stock: z.number().int().safe().nonnegative(),
    sku: z.string().optional(),
    unit: z.enum(PRODUCT_UNITS),
    categoryId: objectIdSchema.optional(),
    fixedCategorySlug: z.string().optional(),
    fixedSubcategorySlug: z.string().optional(),
    storeId: objectIdSchema,
    images: z.array(z.string().refine(isHttpImageUrl)),
    isActive: z.boolean(),
    isFeatured: z.boolean(),
    weight: moneySchema.optional(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .strict();

export type ManagerProductRecord = z.infer<typeof managerProductRecordSchema>;

export const managerCategoryOptionSchema = z.object({
  _id: objectIdSchema,
  name: z.string().min(1),
  slug: z.string().min(1),
});

export const managerCategoryOptionsSchema = z.array(managerCategoryOptionSchema);

export type ManagerCategoryOption = z.infer<typeof managerCategoryOptionSchema>;

export const managerCategoryCatalogOptionSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
});

export const managerCategoryCatalogSchema = z.array(
  managerCategoryCatalogOptionSchema,
);

export type ManagerCategoryCatalogOption = z.infer<
  typeof managerCategoryCatalogOptionSchema
>;

const managerPageFields = {
  total: z.number().int().nonnegative(),
  page: z.number().int().min(1),
  totalPages: z.number().int().nonnegative(),
};

export const managerProductsPageSchema = z
  .object({
    ...managerPageFields,
    products: z.array(managerProductRecordSchema),
  })
  .strict();

const orderItemSchema = z
  .object({
    productId: objectIdSchema,
    name: z.string().min(1),
    slug: z.string().min(1),
    quantity: z.number().int().safe().min(1),
    price: moneySchema,
    total: moneySchema,
  })
  .strict();

export const managerOrderRecordSchema = z
  .object({
    _id: objectIdSchema,
    userId: objectIdSchema,
    storeId: objectIdSchema,
    items: z.array(orderItemSchema).min(1),
    subtotal: moneySchema,
    tax: moneySchema,
    shippingFee: moneySchema,
    discount: moneySchema,
    total: moneySchema,
    status: managerOrderStatusSchema,
    paymentStatus: z.enum(["pending", "paid", "failed", "refunded"]),
    paymentProvider: z.enum(["sslcommerz", "cod"]),
    paymentId: objectIdSchema.optional(),
    address: z.record(z.string(), z.unknown()),
    cartClearedAt: z.string().optional(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .strict();

export type ManagerOrderRecord = z.infer<typeof managerOrderRecordSchema>;

export const managerOrdersPageSchema = z
  .object({
    ...managerPageFields,
    orders: z.array(managerOrderRecordSchema),
  })
  .strict();

const optionalNumericFilter = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" || (Number.isFinite(Number(value)) && Number(value) >= 0),
    "Enter a valid non-negative value",
  );

export const managerProductFiltersSchema = z
  .object({
    search: z.string().trim().max(200, "Search is limited to 200 characters"),
    minPrice: optionalNumericFilter,
    maxPrice: optionalNumericFilter,
    minStock: optionalNumericFilter,
    maxStock: optionalNumericFilter,
    unit: z.enum(["", ...PRODUCT_UNITS]),
    isActive: z.enum(["", "true", "false"]),
    isFeatured: z.enum(["", "true", "false"]),
  })
  .superRefine((filters, context) => {
    for (const key of ["minPrice", "maxPrice"] as const) {
      if (filters[key] && !isValidMoney(Number(filters[key]))) {
        context.addIssue({
          code: "custom",
          path: [key],
          message: "Prices can have at most two decimal places",
        });
      }
    }

    for (const key of ["minStock", "maxStock"] as const) {
      if (filters[key] && !Number.isSafeInteger(Number(filters[key]))) {
        context.addIssue({
          code: "custom",
          path: [key],
          message: "Stock filters must be whole numbers",
        });
      }
    }

    if (
      filters.minPrice &&
      filters.maxPrice &&
      Number(filters.minPrice) > Number(filters.maxPrice)
    ) {
      context.addIssue({
        code: "custom",
        path: ["maxPrice"],
        message: "Maximum price must be greater than or equal to minimum price",
      });
    }
    if (
      filters.minStock &&
      filters.maxStock &&
      Number(filters.minStock) > Number(filters.maxStock)
    ) {
      context.addIssue({
        code: "custom",
        path: ["maxStock"],
        message: "Maximum stock must be greater than or equal to minimum stock",
      });
    }
  });

export type ManagerProductFilters = z.infer<typeof managerProductFiltersSchema>;

export const EMPTY_MANAGER_PRODUCT_FILTERS: ManagerProductFilters = {
  search: "",
  minPrice: "",
  maxPrice: "",
  minStock: "",
  maxStock: "",
  unit: "",
  isActive: "",
  isFeatured: "",
};

export function buildManagerProductsUrl(
  page: number,
  limit: number,
  filters: ManagerProductFilters,
): string {
  const parsed = managerProductFiltersSchema.parse(filters);
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (parsed.search) params.set("search", parsed.search);
  if (parsed.minPrice) params.set("minPrice", parsed.minPrice);
  if (parsed.maxPrice) params.set("maxPrice", parsed.maxPrice);
  if (parsed.minStock) params.set("minStock", parsed.minStock);
  if (parsed.maxStock) params.set("maxStock", parsed.maxStock);
  if (parsed.unit) params.set("unit", parsed.unit);
  if (parsed.isActive) params.set("isActive", parsed.isActive);
  if (parsed.isFeatured) params.set("isFeatured", parsed.isFeatured);
  return `/api/manager/products?${params.toString()}`;
}

export const managerOrderFiltersSchema = z
  .object({
    orderId: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || objectIdSchema.safeParse(value).success,
        "Enter a valid 24-character order ID",
      ),
    status: z.enum(["", ...managerOrderStatusSchema.options]),
    paymentStatus: z.enum(["", "pending", "paid", "failed", "refunded"]),
    paymentProvider: z.enum(["", "sslcommerz", "cod"]),
  })
  .strict();

export type ManagerOrderFilters = z.infer<typeof managerOrderFiltersSchema>;

export const EMPTY_MANAGER_ORDER_FILTERS: ManagerOrderFilters = {
  orderId: "",
  status: "",
  paymentStatus: "",
  paymentProvider: "",
};

export function buildManagerOrdersUrl(
  page: number,
  limit: number,
  filters: ManagerOrderFilters,
): string {
  const parsed = managerOrderFiltersSchema.parse(filters);
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (parsed.orderId) params.set("orderId", parsed.orderId);
  if (parsed.status) params.set("status", parsed.status);
  if (parsed.paymentStatus) params.set("paymentStatus", parsed.paymentStatus);
  if (parsed.paymentProvider)
    params.set("paymentProvider", parsed.paymentProvider);
  return `/api/manager/orders?${params.toString()}`;
}

export const managerProductFormSchema = productFormSchema.safeExtend({
  categoryId: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || objectIdSchema.safeParse(value).success,
      "Enter a valid category ID",
    ),
});

export function managerProductFormValues(
  product?: ManagerProductRecord,
): ProductFormValues {
  if (!product) return { ...EMPTY_PRODUCT_FORM };
  return {
    name: product.name,
    description: product.description ?? "",
    categoryId: product.categoryId ?? "",
    fixedCategorySlug: product.fixedCategorySlug ?? "",
    fixedSubcategorySlug: product.fixedSubcategorySlug ?? "",
    price: String(product.price),
    discountPrice:
      product.discountPrice === undefined ? "" : String(product.discountPrice),
    stock: String(product.stock),
    unit: product.unit,
    imageUrlsText: product.images.join("\n"),
    isActive: product.isActive,
    isFeatured: product.isFeatured,
  };
}

export interface ManagerProductMutationPayload {
  name: string;
  slug: string;
  description: string;
  categoryId?: string;
  fixedCategorySlug: string;
  fixedSubcategorySlug: string;
  price: number;
  discountPrice?: number;
  stock?: number;
  unit: (typeof PRODUCT_UNITS)[number];
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
}

export function buildManagerProductPayload(
  form: z.output<typeof managerProductFormSchema>,
  isEditing: boolean,
): ManagerProductMutationPayload {
  const payload: ManagerProductMutationPayload = {
    name: form.name,
    slug: slugifyProductName(form.name),
    description: form.description,
    ...(form.categoryId ? { categoryId: form.categoryId } : {}),
    fixedCategorySlug: form.fixedCategorySlug,
    fixedSubcategorySlug: form.fixedSubcategorySlug,
    price: form.price,
    ...(form.discountPrice !== undefined
      ? { discountPrice: form.discountPrice }
      : {}),
    ...(!isEditing ? { stock: form.stock } : {}),
    unit: form.unit,
    images: parseImageUrlsText(form.imageUrlsText),
    isActive: form.isActive,
    isFeatured: form.isFeatured,
  };
  return payload;
}

export const stockAdjustmentSchema = z
  .string()
  .trim()
  .regex(/^-?\d+$/, "Enter a whole-number stock adjustment")
  .transform(Number)
  .refine(Number.isSafeInteger, "Adjustment is outside the supported range")
  .refine((value) => value !== 0, "Adjustment cannot be zero");

export const MANAGER_ORDER_FLOW: readonly ManagerOrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "ready_for_delivery",
  "out_for_delivery",
  "delivered",
];

const NEXT_ORDER_STATUS: Partial<
  Record<ManagerOrderStatus, ManagerOrderStatus>
> = {
  pending: "confirmed",
  confirmed: "processing",
  processing: "ready_for_delivery",
  ready_for_delivery: "out_for_delivery",
  out_for_delivery: "delivered",
};

const CANCELLABLE_ORDER_STATUSES: readonly ManagerOrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "ready_for_delivery",
];

export function availableManagerOrderActions(order: {
  status: ManagerOrderStatus;
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  paymentProvider: "sslcommerz" | "cod";
}): ManagerOrderStatus[] {
  const canAdvance =
    order.paymentStatus === "paid" ||
    (order.paymentProvider === "cod" && order.paymentStatus === "pending");

  const actions: ManagerOrderStatus[] = [];
  const nextStatus = NEXT_ORDER_STATUS[order.status];

  if (nextStatus && canAdvance) {
    actions.push(nextStatus);
  }
  if (
    (CANCELLABLE_ORDER_STATUSES.includes(order.status) ||
      (order.status === "out_for_delivery" &&
        order.paymentProvider === "sslcommerz")) &&
    order.paymentStatus !== "paid"
  ) {
    actions.push("cancelled");
  }
  return actions;
}

export function managerOrderActionUnavailableMessage(order: {
  status: ManagerOrderStatus;
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  paymentProvider: "sslcommerz" | "cod";
}): string | undefined {
  if (order.paymentProvider === "cod" && order.paymentStatus === "pending") {
    return "Cash on delivery is collected when the order is delivered.";
  }
  if (order.paymentStatus !== "paid") {
    return "Complete online payment before advancing the order. Unpaid online orders are automatically cancelled after one hour.";
  }
  if (order.status !== "out_for_delivery") return undefined;
  return undefined;
}

export function managerOrderProgress(status: ManagerOrderStatus): number {
  return MANAGER_ORDER_FLOW.indexOf(status);
}
