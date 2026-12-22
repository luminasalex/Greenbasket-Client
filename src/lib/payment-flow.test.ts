import assert from "node:assert/strict";
import test from "node:test";
import {
  clearSandboxPaymentFlow,
  createSandboxPaymentFlow,
  getSandboxCheckoutUrl,
  readSandboxPaymentFlow,
  saveSandboxPaymentFlow,
} from "./payment-flow.ts";

const firstOrderId = "0123456789abcdef01234567";
const secondOrderId = "89abcdef0123456701234567";

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}

test("initializes a sequential flow for each distinct valid order", () => {
  assert.deepEqual(
    createSandboxPaymentFlow([firstOrderId, secondOrderId, firstOrderId]),
    {
      allOrderIds: [firstOrderId, secondOrderId],
      remainingOrderIds: [firstOrderId, secondOrderId],
      activeOrderId: firstOrderId,
      transactionId: null,
    },
  );
  assert.throws(() => createSandboxPaymentFlow(["not-an-order-id"]));
});

test("persists and clears the payment flow in session storage", () => {
  const storage = createMemoryStorage();
  const flow = createSandboxPaymentFlow([firstOrderId, secondOrderId]);

  saveSandboxPaymentFlow(storage, flow);
  assert.deepEqual(readSandboxPaymentFlow(storage), flow);

  clearSandboxPaymentFlow(storage);
  assert.equal(readSandboxPaymentFlow(storage), null);
});

test("accepts only HTTPS SSLCommerz sandbox checkout URLs", () => {
  assert.equal(
    getSandboxCheckoutUrl("https://sandbox.sslcommerz.com/gwprocess/v4/test"),
    "https://sandbox.sslcommerz.com/gwprocess/v4/test",
  );
  assert.throws(() =>
    getSandboxCheckoutUrl("https://securepay.sslcommerz.com/gwprocess/test"),
  );
  assert.throws(() =>
    getSandboxCheckoutUrl("http://sandbox.sslcommerz.com/gwprocess/test"),
  );
  assert.throws(() =>
    getSandboxCheckoutUrl("https://user@sandbox.sslcommerz.com/gwprocess/test"),
  );
});
