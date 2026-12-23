"use client";

import * as React from "react";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { getApiErrorMessage, type Order } from "@/lib/cart-checkout";
import {
  clearSandboxPaymentFlow,
  createSandboxPaymentFlow,
  readSandboxPaymentFlow,
  saveSandboxPaymentFlow,
  type SandboxPaymentFlow,
} from "@/lib/payment-flow";
import {
  initiateSandboxPayment,
  retrySandboxPayment,
  verifySandboxPayment,
} from "@/lib/payment-api";

export type PaymentResultOutcome = "success" | "failure" | "cancelled";

type ResultStatus =
  "loading" | "paid" | "pending" | "failed" | "error" | "redirecting";

interface PaymentResultProps {
  outcome: PaymentResultOutcome;
}

function PaymentResultContent({ outcome }: PaymentResultProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const transactionId =
    searchParams.get("tran_id") ?? searchParams.get("transactionId") ?? "";
  const validationId = searchParams.get("val_id") ?? "";
  const orderIdFromUrl = searchParams.get("orderId") ?? "";

  const [status, setStatus] = useState<ResultStatus>("loading");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const retryStarted = useRef(false);

  const loadOrder = useCallback(async (id: string) => {
    const result = await api.get<Order>(
      `/api/orders/${encodeURIComponent(id)}`,
      { cache: "no-store" },
    );
    setOrder(result);
    return result;
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) return;

    let cancelled = false;
    const timeout = window.setTimeout(() => {
      if (cancelled) return;
      setError(
        "Payment verification took too long. Check My Orders; do not retry while the server status is uncertain.",
      );
      setStatus("error");
    }, 20_000);
    const run = async () => {
      setStatus("loading");
      setError(null);
      try {
        const savedFlow = readSandboxPaymentFlow(window.sessionStorage);

        if (outcome === "success") {
          if (!transactionId || !validationId) {
            throw new Error(
              "The gateway did not provide the references needed for server verification.",
            );
          }

          const verification = await verifySandboxPayment(
            transactionId,
            validationId,
          );
          if (
            verification.transactionId !== transactionId ||
            !["paid", "already_processed"].includes(verification.status)
          ) {
            throw new Error("The server could not confirm this payment.");
          }

          const flowMatches =
            savedFlow?.activeOrderId &&
            savedFlow.transactionId === transactionId;
          if (!flowMatches || !savedFlow) {
            if (!cancelled) setStatus("paid");
            return;
          }

          const confirmedOrder = await loadOrder(savedFlow.activeOrderId);
          if (confirmedOrder.paymentStatus !== "paid") {
            throw new Error(
              "Payment verification completed, but the order is not yet marked paid. Check your orders before taking further action.",
            );
          }
          if (cancelled) return;

          const remainingOrderIds = savedFlow.remainingOrderIds.slice(1);
          if (remainingOrderIds.length > 0) {
            const nextOrderId = remainingOrderIds[0]!;
            const nextFlow: SandboxPaymentFlow = {
              ...savedFlow,
              remainingOrderIds,
              activeOrderId: nextOrderId,
              transactionId: null,
            };
            saveSandboxPaymentFlow(window.sessionStorage, nextFlow);
            try {
              const nextPayment = await initiateSandboxPayment(nextOrderId);
              saveSandboxPaymentFlow(window.sessionStorage, {
                ...nextFlow,
                transactionId: nextPayment.transactionId,
              });
              window.location.assign(nextPayment.checkoutUrl);
              if (!cancelled) setStatus("redirecting");
              return;
            } catch {
              router.replace(
                `/checkout/payment/failure?orderId=${encodeURIComponent(nextOrderId)}&reason=initiation`,
              );
              return;
            }
          }

          const allOrders = await Promise.all(
            savedFlow.allOrderIds.map((id) =>
              api.get<Order>(`/api/orders/${encodeURIComponent(id)}`, {
                cache: "no-store",
              }),
            ),
          );
          if (allOrders.some((item) => item.paymentStatus !== "paid")) {
            throw new Error(
              "The server has not confirmed payment for every order in this checkout.",
            );
          }
          clearSandboxPaymentFlow(window.sessionStorage);
          router.replace(
            `/checkout/success?orderIds=${encodeURIComponent(savedFlow.allOrderIds.join(","))}`,
          );
          return;
        }

        const matchesTransaction =
          savedFlow &&
          (!transactionId || savedFlow.transactionId === transactionId);
        const orderId =
          orderIdFromUrl || (matchesTransaction ? savedFlow.activeOrderId : "");
        if (!orderId) {
          setStatus("error");
          setError(
            "We could not match this gateway return to an order. Check your account orders for the server-confirmed payment status.",
          );
          return;
        }

        const currentOrder = await loadOrder(orderId);
        if (cancelled) return;
        setStatus(
          currentOrder.paymentStatus === "paid"
            ? "paid"
            : currentOrder.paymentStatus === "failed"
              ? "failed"
              : "pending",
        );
      } catch (err) {
        if (cancelled) return;
        setError(
          getApiErrorMessage(err, "Unable to verify payment status right now."),
        );
        setStatus("error");
      }
    };

    void run();
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [
    authLoading,
    isAuthenticated,
    outcome,
    transactionId,
    validationId,
    orderIdFromUrl,
    loadOrder,
    router,
  ]);

  const handleRetry = async () => {
    if (!order || retryStarted.current || order.paymentStatus !== "failed") {
      return;
    }
    retryStarted.current = true;
    setIsRetrying(true);
    setError(null);
    try {
      const attempt = await retrySandboxPayment(order._id);
      if (
        attempt.orderId !== order._id ||
        attempt.provider !== "sslcommerz" ||
        attempt.status !== "pending"
      ) {
        throw new Error("The server did not create an eligible sandbox retry.");
      }

      const savedFlow = readSandboxPaymentFlow(window.sessionStorage);
      const nextFlow =
        savedFlow?.activeOrderId === order._id
          ? { ...savedFlow, transactionId: null }
          : createSandboxPaymentFlow([order._id]);
      saveSandboxPaymentFlow(window.sessionStorage, nextFlow);
      const initiation = await initiateSandboxPayment(order._id);
      saveSandboxPaymentFlow(window.sessionStorage, {
        ...nextFlow,
        transactionId: initiation.transactionId,
      });
      window.location.assign(initiation.checkoutUrl);
      setStatus("redirecting");
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Unable to safely retry this payment right now.",
        ),
      );
      try {
        const refreshedOrder = await loadOrder(order._id);
        setStatus(
          refreshedOrder.paymentStatus === "paid"
            ? "paid"
            : refreshedOrder.paymentStatus === "failed"
              ? "failed"
              : "pending",
        );
      } catch (refreshError) {
        setError(
          getApiErrorMessage(
            refreshError,
            "Unable to refresh the server payment status.",
          ),
        );
      }
    } finally {
      retryStarted.current = false;
      setIsRetrying(false);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-lg space-y-5">
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const query = searchParams.toString();
    const currentPath = pathname ?? "/checkout/payment/failure";
    const callbackUrl = query ? `${currentPath}?${query}` : currentPath;
    return (
      <Card className="mx-auto max-w-lg text-center">
        <CardHeader>
          <CardTitle className="font-display text-2xl">
            Sign in to verify your payment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Sign in with the customer account used for this order. Payment
            status is only confirmed by the server.
          </p>
        </CardContent>
        <CardFooter className="justify-center">
          <Button asChild>
            <Link
              href={`/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`}
            >
              Sign In
            </Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (status === "loading" || status === "redirecting") {
    return (
      <div className="mx-auto max-w-lg space-y-5">
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    );
  }

  const isPaid = status === "paid";
  const isServerFailed = status === "failed";
  const title = isPaid
    ? "Payment confirmed"
    : isServerFailed
      ? outcome === "cancelled"
        ? "Payment was not completed"
        : "Payment failed"
      : status === "pending"
        ? "Payment is not confirmed"
        : outcome === "cancelled"
          ? "Payment cancelled"
          : outcome === "failure"
            ? "Payment could not be completed"
            : "Payment verification needed";

  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader className="text-center">
        <div
          className={`mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full ring-1 ${
            isPaid
              ? "bg-forest-50 text-primary ring-forest-200"
              : isServerFailed || status === "error"
                ? "bg-red-50 text-red-600 ring-red-200"
                : "bg-amber-50 text-amber-700 ring-amber-200"
          }`}
        >
          {isPaid ? (
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          ) : isServerFailed || status === "error" ? (
            <XCircle className="h-6 w-6" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          )}
        </div>
        <CardTitle className="font-display text-2xl">{title}</CardTitle>
        {order && (
          <div className="flex justify-center pt-1">
            <Badge variant="outline">Order #{order._id}</Badge>
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4 text-center">
        {isPaid ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            The authenticated payment API verified this transaction. No URL
            status value was used as proof of payment.
          </p>
        ) : isServerFailed ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            The server marked this sandbox attempt as failed. You may retry only
            if the server accepts the retry as safe.
          </p>
        ) : status === "pending" ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            The server has not confirmed a successful payment. This attempt
            remains pending, so another attempt is not available yet. Check your
            orders again before taking further action.
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground">
            Payment status has not been confirmed. Do not retry unless the
            server reports the attempt as safely retryable.
          </p>
        )}

        {order && (
          <div className="rounded-xl border border-border/80 bg-forest-50/40 p-4 text-left text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                Server payment status
              </span>
              <Badge
                variant={order.paymentStatus === "paid" ? "default" : "outline"}
                className="capitalize"
              >
                {order.paymentStatus}
              </Badge>
            </div>
            <div className="mt-2.5 flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              Status is read from the authenticated order API.
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-left text-sm text-red-800"
          >
            {error}
          </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap justify-center gap-2.5">
        {isServerFailed && order?.paymentProvider === "sslcommerz" && (
          <Button onClick={() => void handleRetry()} disabled={isRetrying}>
            {isRetrying ? (
              <>
                <Loader2 className="animate-spin" />
                Retrying...
              </>
            ) : (
              <>
                <RefreshCw />
                Retry Sandbox Payment
              </>
            )}
          </Button>
        )}
        {order && (
          <Button variant="outline" asChild>
            <Link
              href={`/checkout/success?orderId=${encodeURIComponent(order._id)}`}
            >
              View Order
            </Link>
          </Button>
        )}
        <Button variant={order ? "ghost" : "default"} asChild>
          <Link href="/account/orders">My Orders</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

export default function PaymentResultPage({ outcome }: PaymentResultProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="gb-container flex-1 py-12 sm:py-16">
        <Suspense
          fallback={
            <div className="mx-auto max-w-lg">
              <Skeleton className="h-52 w-full rounded-xl" />
            </div>
          }
        >
          <PaymentResultContent outcome={outcome} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
