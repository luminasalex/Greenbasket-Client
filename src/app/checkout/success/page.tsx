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
      <div className="max-w-3xl mx-auto space-y-6">
        <Skeleton className="h-32 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Card className="max-w-lg mx-auto text-center">
        <CardHeader>
          <CardTitle className="text-xl">Sign in to view your order</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600">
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
      <Card className="max-w-lg mx-auto text-center">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500">
            <PackageCheck className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">No order reference found</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600">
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
      <Card className="max-w-lg mx-auto text-center border-red-200">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl text-red-700">
            Could not load order confirmation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600">{error}</p>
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
    <div className="max-w-3xl mx-auto space-y-6">
      <Card className="border-green-200 bg-green-50">
        <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-600 text-white">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-green-900">
              Order Placed Successfully!
            </h1>
            <p className="text-sm text-green-800 mt-1">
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
          <CardHeader className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-lg">Order #{order._id}</CardTitle>
              <div className="flex flex-wrap gap-2">
                <Badge className="capitalize">
                  {order.status.replaceAll("_", " ")}
                </Badge>
                <Badge variant="outline" className="capitalize">
                  Payment: {order.paymentStatus}
                </Badge>
                <Badge variant="secondary">
                  {order.paymentProvider === "sslcommerz"
                    ? "SSLCommerz (Sandbox / Test Mode)"
                    : "Cash on Delivery (COD)"}
                </Badge>
                <PaymentNowButton order={order} />
              </div>
            </div>
            <p className="text-xs text-gray-500">
              Placed on{" "}
              {new Date(order.createdAt).toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            {order.paymentProvider === "sslcommerz" && (
              <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
                SSLCommerz is configured in Sandbox/Test Mode. No live payment
                was initiated or charged for this order.
              </div>
            )}

            {/* Delivery Address Snapshot */}
            <div className="text-sm">
              <h2 className="font-semibold text-gray-900 mb-1">
                Delivery Address
              </h2>
              <p className="text-gray-700">
                {[order.address.firstName, order.address.lastName]
                  .filter(Boolean)
                  .join(" ")}
              </p>
              <p className="text-gray-600">{order.address.street}</p>
              <p className="text-gray-600">
                {[
                  order.address.city,
                  order.address.state,
                  order.address.zipCode,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              <p className="text-gray-600">{order.address.country}</p>
              {order.address.phone && (
                <p className="text-gray-500 mt-0.5">
                  Phone: {order.address.phone}
                </p>
              )}
            </div>

            <Separator />

            {/* Ordered Items */}
            <div>
              <h2 className="text-sm font-semibold text-gray-900 mb-2">
                Items Ordered
              </h2>
              <div className="space-y-2 text-sm">
                {order.items.map((item) => (
                  <div
                    key={`${order._id}-${item.productId}`}
                    className="flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {item.quantity} × {formatCurrency(item.price)}
                      </p>
                    </div>
                    <span className="font-medium text-gray-900 shrink-0">
                      {formatCurrency(item.total)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            {/* Authoritative Totals */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span className="font-medium text-gray-900">
                  {formatCurrency(order.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Discount</span>
                <span className="font-medium text-green-700">
                  -{formatCurrency(order.discount)}
                </span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Tax</span>
                <span className="font-medium text-gray-900">
                  {formatCurrency(order.tax)}
                </span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery charge</span>
                <span className="font-medium text-gray-900">
                  {formatCurrency(order.shippingFee)}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between text-base font-bold text-gray-900">
                <span>Total</span>
                <span className="text-green-700">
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
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        <Suspense
          fallback={
            <div className="max-w-3xl mx-auto space-y-6">
              <Skeleton className="h-32 w-full rounded-lg" />
              <Skeleton className="h-64 w-full rounded-lg" />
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
