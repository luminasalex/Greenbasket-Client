import { api } from "@/lib/api";
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url";

export type PaymentProvider = "cod" | "sslcommerz";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "ready_for_delivery"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export interface CartItem {
  productId: string;
  quantity: number;
  priceAtAdd: number;
}

export interface Cart {
  _id: string;
  userId: string;
  items: CartItem[];
  updatedAt: string;
}

export interface CartMutationResponse {
  cart: Cart;
  item?: CartItem;
}

export interface ProductSummary {
  _id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  discountPrice?: number;
  stock: number;
  unit: string;
  storeId: string;
  images: ImageUrl[];
  isActive: boolean;
}

interface ProductsSearchResponse {
  products: ProductSummary[];
  total: number;
  page: number;
  totalPages: number;
}

export interface Address {
  _id: string;
  label: "home" | "work" | "other";
  firstName: string;
  lastName: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  phone: string;
  isDefault: boolean;
}

export interface OrderItem {
  productId: string;
  name: string;
  slug: string;
  quantity: number;
  price: number;
  total: number;
}

export interface OrderAddressSnapshot {
  label?: string;
  firstName?: string;
  lastName?: string;
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  phone?: string;
}

export interface Order {
  _id: string;
  userId: string;
  storeId: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  shippingFee: number;
  discount: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentProvider: PaymentProvider;
  paymentId?: string;
  address: OrderAddressSnapshot;
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutResponse {
  orders: Array<{
    orderId: string;
    order: Order;
    paymentId: string;
  }>;
}

export interface SummaryEstimate {
  subtotal: number;
  discount: number;
  tax: number;
  deliveryCharge: number;
  total: number;
  storeCount: number;
  itemCount: number;
  hasUnavailableItems: boolean;
}

export function formatCurrency(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export function getFirstValidImageUrl(images: unknown): string | undefined {
  if (!Array.isArray(images)) {
    return undefined;
  }
  return images.find(isHttpImageUrl);
}

/**
 * Fetch active products from the backend so cart and checkout screens display
 * current product details and live prices rather than stale `priceAtAdd` values.
 */
export async function fetchActiveProductsMap(): Promise<
  Map<string, ProductSummary>
> {
  const map = new Map<string, ProductSummary>();
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages && page <= 10) {
    const result = await api.get<ProductsSearchResponse>(
      `/api/products?page=${page}&limit=100`,
      { cache: "no-store" },
    );
    const items = result.products ?? [];
    for (const product of items) {
      if (product._id) {
        map.set(product._id, product);
      }
    }
    totalPages = result.totalPages > 0 ? result.totalPages : 1;
    page += 1;
  }

  return map;
}

/**
 * Compute a display-only estimate matching the backend order pricing rules
 * (5% tax after discount, $5.00 shipping fee per store).
 *
 * Never send these values to the backend. The backend always recalculates and
 * persists authoritative totals during checkout.
 */
export function calculateSummaryEstimate(
  items: readonly CartItem[],
  productsById: ReadonlyMap<string, ProductSummary>,
): SummaryEstimate {
  let subtotalCents = 0;
  let discountCents = 0;
  let itemCount = 0;
  let hasUnavailableItems = false;
  const storeIds = new Set<string>();

  for (const item of items) {
    itemCount += item.quantity;
    const product = productsById.get(item.productId);
    if (
      !product ||
      !product.isActive ||
      !Number.isFinite(product.price) ||
      item.quantity > product.stock
    ) {
      hasUnavailableItems = true;
      continue;
    }

    storeIds.add(product.storeId);
    const unitPriceCents = Math.round(product.price * 100);
    subtotalCents += unitPriceCents * item.quantity;

    if (
      product.discountPrice !== undefined &&
      Number.isFinite(product.discountPrice) &&
      product.discountPrice <= product.price
    ) {
      const unitDiscountCents = Math.max(
        0,
        unitPriceCents - Math.round(product.discountPrice * 100),
      );
      discountCents += unitDiscountCents * item.quantity;
    }
  }

  const taxCents =
    subtotalCents > 0 ? Math.round((subtotalCents - discountCents) * 0.05) : 0;
  const deliveryCents = storeIds.size * 500;
  const totalCents = Math.max(
    0,
    subtotalCents + taxCents + deliveryCents - discountCents,
  );

  return {
    subtotal: subtotalCents / 100,
    discount: discountCents / 100,
    tax: taxCents / 100,
    deliveryCharge: deliveryCents / 100,
    total: totalCents / 100,
    storeCount: storeIds.size,
    itemCount,
    hasUnavailableItems,
  };
}

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return fallback;
}
