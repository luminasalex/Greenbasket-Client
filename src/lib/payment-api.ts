import { api } from "@/lib/api";
import {
  getSandboxCheckoutUrl,
  type PaymentRetry,
  type PaymentVerification,
  type SandboxPaymentInitiation,
} from "@/lib/payment-flow";

export async function initiateSandboxPayment(
  orderId: string,
): Promise<SandboxPaymentInitiation> {
  const initiation = await api.post<
    SandboxPaymentInitiation,
    { orderId: string }
  >("/api/payments/initiate", { orderId });
  if (
    !initiation ||
    typeof initiation.paymentId !== "string" ||
    typeof initiation.transactionId !== "string" ||
    !initiation.transactionId.trim()
  ) {
    throw new Error("The server returned an invalid sandbox payment response.");
  }
  return {
    ...initiation,
    checkoutUrl: getSandboxCheckoutUrl(initiation.checkoutUrl),
  };
}

export async function verifySandboxPayment(
  transactionId: string,
  validationId: string,
): Promise<PaymentVerification> {
  return api.post<
    PaymentVerification,
    { transactionId: string; validationId: string }
  >("/api/payments/verify", { transactionId, validationId });
}

export async function retrySandboxPayment(
  orderId: string,
): Promise<PaymentRetry> {
  return api.post<PaymentRetry, Record<string, never>>(
    `/api/payments/orders/${encodeURIComponent(orderId)}/retry`,
    {},
  );
}
