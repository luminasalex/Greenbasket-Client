"use client";

import { useRef, useState } from "react";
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
  const initiationStarted = useRef(false);

  if (
    order.paymentStatus !== "pending" ||
    order.paymentProvider !== "sslcommerz" ||
    !["pending", "confirmed"].includes(order.status)
  ) {
    return null;
  }

  const handlePaymentNow = async () => {
    if (initiationStarted.current) return;
    initiationStarted.current = true;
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
      const errorMessage = error instanceof Error ? error.message : "";
      const isCustomerAccessError =
        /\b403\b|forbidden|customer profile only|customer account is inactive/i.test(
          errorMessage,
        );
      const description =
        isCustomerAccessError
          ? "Payments are available only to an active customer account. Sign in with the customer account that placed this order."
          : /\b409\b|already (?:been )?attempted|already in progress/i.test(
          errorMessage,
        )
          ? "We couldn't confirm the previous payment session. Check your order status before trying again."
          : getApiErrorMessage(
              error,
              "Please try again or check your order status.",
            );
      toast({
        title: "Unable to start payment",
        description,
        variant: "destructive",
      });
      initiationStarted.current = false;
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
