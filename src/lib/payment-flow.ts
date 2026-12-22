const PAYMENT_FLOW_STORAGE_KEY = "greenbasket:sandbox-payment-flow";
const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

export interface SandboxPaymentFlow {
  allOrderIds: string[];
  remainingOrderIds: string[];
  activeOrderId: string;
  transactionId: string | null;
}

export interface SandboxPaymentInitiation {
  paymentId: string;
  transactionId: string;
  checkoutUrl: string;
}

export interface PaymentVerification {
  processed: boolean;
  status: "paid" | "already_processed";
  transactionId: string;
}

export interface PaymentRetry {
  _id: string;
  orderId: string;
  status: "pending" | "paid" | "failed" | "refunded";
  provider: "sslcommerz" | "cod";
}

type PaymentFlowStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function createSandboxPaymentFlow(
  orderIds: string[],
): SandboxPaymentFlow {
  const uniqueIds = [...new Set(orderIds)];
  if (
    uniqueIds.length === 0 ||
    uniqueIds.some((id) => !OBJECT_ID_PATTERN.test(id))
  ) {
    throw new Error("Checkout returned invalid order references.");
  }
  return {
    allOrderIds: uniqueIds,
    remainingOrderIds: uniqueIds,
    activeOrderId: uniqueIds[0]!,
    transactionId: null,
  };
}

export function saveSandboxPaymentFlow(
  storage: PaymentFlowStorage,
  flow: SandboxPaymentFlow,
): void {
  storage.setItem(PAYMENT_FLOW_STORAGE_KEY, JSON.stringify(flow));
}

export function readSandboxPaymentFlow(
  storage: PaymentFlowStorage,
): SandboxPaymentFlow | null {
  const serialized = storage.getItem(PAYMENT_FLOW_STORAGE_KEY);
  if (!serialized) return null;

  try {
    const value: unknown = JSON.parse(serialized);
    if (
      typeof value !== "object" ||
      value === null ||
      !("allOrderIds" in value) ||
      !("remainingOrderIds" in value) ||
      !("activeOrderId" in value) ||
      !("transactionId" in value)
    ) {
      return null;
    }

    const flow = value as SandboxPaymentFlow;
    if (
      !Array.isArray(flow.allOrderIds) ||
      !Array.isArray(flow.remainingOrderIds) ||
      flow.allOrderIds.some(
        (id) => typeof id !== "string" || !OBJECT_ID_PATTERN.test(id),
      ) ||
      flow.remainingOrderIds.some(
        (id) => typeof id !== "string" || !flow.allOrderIds.includes(id),
      ) ||
      typeof flow.activeOrderId !== "string" ||
      flow.remainingOrderIds[0] !== flow.activeOrderId ||
      (flow.transactionId !== null && typeof flow.transactionId !== "string")
    ) {
      return null;
    }
    return flow;
  } catch {
    return null;
  }
}

export function clearSandboxPaymentFlow(storage: PaymentFlowStorage): void {
  storage.removeItem(PAYMENT_FLOW_STORAGE_KEY);
}

export function getSandboxCheckoutUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("SSLCommerz did not return a valid sandbox checkout URL.");
  }
  if (
    url.protocol !== "https:" ||
    url.hostname !== "sandbox.sslcommerz.com" ||
    (url.port !== "" && url.port !== "443") ||
    url.username !== "" ||
    url.password !== "" ||
    url.hash !== ""
  ) {
    throw new Error(
      "Payment redirect was blocked because it was not a sandbox URL.",
    );
  }
  return url.toString();
}
