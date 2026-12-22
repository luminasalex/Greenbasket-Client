"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { getApiErrorMessage, type Order } from "@/lib/cart-checkout";
import {
  createSandboxPaymentFlow,
  saveSandboxPaymentFlow,
} from "@/lib/payment-flow";
import { initiateSandboxPayment } from "@/lib/payment-api";

export function PaymentNowButton({
  order,
}: {
  order: Pick<
    Order,
    "_id" | "status" | "paymentStatus" | "paymentProvider"
  >;
}) {
  const [isStarting, setIsStarting] = useState(false);

  if (
    order.paymentStatus !== "pending" ||
    order.paymentProvider !== "sslcommerz" ||
    !["pending", "confirmed"].includes(order.status)
  ) {
    return null;
  }

  const handlePaymentNow = async () => {
    if (isStarting) return;
    setIsStarting(true);

    try {
      const flow = createSandboxPaymentFlow([order._id]);
      saveSandboxPaymentFlow(window.sessionStorage, flow);
      const initiation = await initiateSandboxPayment(order._id);
      saveSandboxPaymentFlow(window.sessionStorage, {
        ...flow,
        transactionId: initiation.transactionId,
      });
      window.location.assign(initiation.checkoutUrl);
    } catch (error) {
      toast({
        title: "Unable to start payment",
        description: getApiErrorMessage(
          error,
          "Please try again or check your order status.",
        ),
        variant: "destructive",
      });
      setIsStarting(false);
    }
  };

  return (
    <Button
      type="button"
      size="sm"
      onClick={() => void handlePaymentNow()}
      disabled={isStarting}
    >
      {isStarting ? (
        <>
          <Loader2 className="animate-spin" />
          Starting...
        </>
      ) : (
        "Payment Now"
      )}
    </Button>
  );
}
