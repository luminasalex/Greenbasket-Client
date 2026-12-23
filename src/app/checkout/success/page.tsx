"use client";

import * as React from "react";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, PackageCheck } from "lucide-react";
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { PaymentNowButton } from "@/components/orders/payment-now-button";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import {
  formatCurrency,
  getApiErrorMessage,
  type Order,
} from "@/lib/cart-checkout";

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const orderIds = useMemo(() => {
    const raw =
      searchParams.get("orderIds") ?? searchParams.get("orderId") ?? "";
    return raw
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id.length > 0);
  }, [searchParams]);

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (orderIds.length === 0) {
      setOrders([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const fetchedOrders = await Promise.all(
        orderIds.map((id) =>
          api.get<Order>(`/api/orders/${encodeURIComponent(id)}`, {
            cache: "no-store",
          }),
        ),
      );
      setOrders(fetchedOrders);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "Unable to load your confirmed order details right now.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [orderIds]);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    if (orderIds.length === 0) return;

    let cancelled = false;
    Promise.all(
      orderIds.map((id) =>
        api.get<Order>(`/api/orders/${encodeURIComponent(id)}`, {
          cache: "no-store",
        }),
      ),
    )
      .then((fetchedOrders) => {
        if (cancelled) return;
        setOrders(fetchedOrders);
        setError(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          getApiErrorMessage(
            err,
            "Unable to load your confirmed order details right now.",
          ),
        );
        setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, orderIds]);

  if (authLoading || (isAuthenticated && orderIds.length > 0 && isLoading)) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <CardHeader>
          <CardTitle className="font-display text-2xl">
            Sign in to view your order
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Please sign in with the customer account used to place this order.
          </p>
        </CardContent>
        <CardFooter className="justify-center gap-3">
          <Button asChild>
            <Link href="/sign-in?callbackUrl=/account/orders">Sign In</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (orderIds.length === 0) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-forest-50 text-forest-700 ring-1 ring-forest-200">
            <PackageCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <CardTitle className="font-display text-2xl">
            No order reference found
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            We could not find an order ID in this URL. You can view your placed
            orders from your account page.
          </p>
        </CardContent>
        <CardFooter className="justify-center gap-3">
          <Button asChild>
            <Link href="/account/orders">View My Orders</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="mx-auto max-w-lg border-red-200 text-center">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <CardTitle className="font-display text-2xl text-red-700">
            Could not load order confirmation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{error}</p>
        </CardContent>
        <CardFooter className="justify-center gap-3">
          <Button onClick={() => void loadOrders()}>Try Again</Button>
          <Button variant="outline" asChild>
            <Link href="/account/orders">My Orders</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 sm:space-y-6">
      <Card className="border-forest-200 bg-forest-50/90">
        <CardContent className="flex flex-row items-start gap-3 p-4 sm:items-center sm:gap-4 sm:p-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground sm:h-12 sm:w-12">
            <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-xl font-semibold text-forest-950 sm:text-3xl">
              Order Placed Successfully!
            </h1>
            <p className="mt-0.5 text-xs leading-relaxed text-forest-800 sm:mt-1 sm:text-sm">
              Thank you for shopping with GreenBasket.{" "}
              {orders.every((order) => order.paymentProvider === "cod")
                ? "Pay the delivery person when your order arrives. You can track its status below."
                : orders.length > 1
                  ? `Your cart was split into ${orders.length} store orders.`
                  : "Your order has been confirmed by the server with authoritative totals below."}
            </p>
          </div>
        </CardContent>
      </Card>

      {orders.map((order) => (
        <Card key={order._id}>
          <CardHeader className="space-y-2 border-b border-border/60 bg-background/40 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="break-all text-base font-semibold sm:text-lg">
                Order #{order._id}
              </CardTitle>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <Badge className="text-[10px] capitalize sm:text-xs">
                  {order.status.replaceAll("_", " ")}
                </Badge>
                <Badge variant="outline" className="text-[10px] capitalize sm:text-xs">
                  Payment: {order.paymentStatus}
                </Badge>
                <Badge variant="secondary" className="text-[10px] sm:text-xs">
                  {order.paymentProvider === "sslcommerz"
                    ? "SSLCommerz (Sandbox / Test Mode)"
                    : "Cash on Delivery (COD)"}
                </Badge>
                <PaymentNowButton order={order} />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground sm:text-xs">
              Placed on{" "}
              {new Date(order.createdAt).toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </CardHeader>

          <CardContent className="space-y-4 p-4 pt-4 sm:space-y-5 sm:p-6 sm:pt-5">
            {order.paymentProvider === "sslcommerz" && (
              <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs leading-relaxed text-sky-900">
                SSLCommerz is configured in Sandbox/Test Mode. No live payment
                was initiated or charged for this order.
              </div>
            )}

            {/* Delivery Address Snapshot */}
            <div className="text-sm">
              <h2 className="mb-1.5 font-semibold text-foreground">
                Delivery Address
              </h2>
              <p className="font-medium text-foreground">
                {[order.address.firstName, order.address.lastName]
                  .filter(Boolean)
                  .join(" ")}
              </p>
              <p className="text-muted-foreground">{order.address.street}</p>
              <p className="text-muted-foreground">
                {[
                  order.address.city,
                  order.address.state,
                  order.address.zipCode,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              <p className="text-muted-foreground">{order.address.country}</p>
              {order.address.phone && (
                <p className="mt-1 text-muted-foreground tabular-nums">
                  Phone: {order.address.phone}
                </p>
              )}
            </div>

            <Separator />

            {/* Ordered Items */}
            <div>
              <h2 className="mb-2.5 text-sm font-semibold text-foreground">
                Items Ordered
              </h2>
              <div className="space-y-2.5 text-sm tabular-nums">
                {order.items.map((item) => (
                  <div
                    key={`${order._id}-${item.productId}`}
                    className="flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.quantity} × {formatCurrency(item.price)}
                      </p>
                    </div>
                    <span className="shrink-0 font-medium text-foreground">
                      {formatCurrency(item.total)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            {/* Authoritative Totals */}
            <div className="space-y-2 text-sm tabular-nums">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span className="font-medium text-foreground">
                  {formatCurrency(order.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Discount</span>
                <span className="font-medium text-primary">
                  -{formatCurrency(order.discount)}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Tax</span>
                <span className="font-medium text-foreground">
                  {formatCurrency(order.tax)}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Delivery charge</span>
                <span className="font-medium text-foreground">
                  {formatCurrency(order.shippingFee)}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between text-base font-bold text-foreground">
                <span>Total</span>
                <span className="text-primary">
                  {formatCurrency(order.total)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Button asChild>
          <Link href="/shop">Continue Shopping</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/account/orders">View My Orders</Link>
        </Button>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="gb-container flex-1 py-5 sm:py-12">
        <Suspense
          fallback={
            <div className="mx-auto max-w-3xl space-y-6">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-64 w-full rounded-xl" />
            </div>
          }
        >
          <OrderSuccessContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
