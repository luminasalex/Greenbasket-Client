"use client";

import * as React from "react";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Package,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { PaymentNowButton } from "@/components/orders/payment-now-button";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import {
  formatCurrency,
  getApiErrorMessage,
  type Order,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/cart-checkout";

function getOrderStatusVariant(
  status: OrderStatus,
): "default" | "secondary" | "destructive" | "outline" {
  if (status === "cancelled") return "destructive";
  if (status === "delivered") return "default";
  if (status === "pending") return "outline";
  return "secondary";
}

function getPaymentStatusVariant(
  status: PaymentStatus,
): "default" | "secondary" | "destructive" | "outline" {
  if (status === "paid") return "default";
  if (status === "failed") return "destructive";
  if (status === "refunded") return "secondary";
  return "outline";
}

function canCancelOrder(order: Order): boolean {
  return (
    (order.status === "pending" || order.status === "confirmed") &&
    order.paymentStatus !== "paid"
  );
}

export default function OrdersPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<Order[]>("/api/orders", { cache: "no-store" });
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your order history."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    let cancelled = false;
    api
      .get<Order[]>("/api/orders", { cache: "no-store" })
      .then((data) => {
        if (cancelled) return;
        setOrders(Array.isArray(data) ? data : []);
        setError(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, "Unable to load your order history."));
        setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    setFeedback(null);
    try {
      await api.post<
        { success: true; order: Order },
        Record<string, never>
      >(`/api/orders/${encodeURIComponent(cancelTarget._id)}/cancel`, {});
      setCancelTarget(null);
      setFeedback({
        type: "success",
        message: "Order cancelled successfully.",
      });
      await loadOrders();
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(
          err,
          "Failed to cancel this order. Please try again.",
        ),
      });
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-5 sm:px-6 sm:py-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-8 sm:gap-4">
          <div>
            <h1 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-4xl">
              My Orders
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground sm:mt-1.5 sm:text-sm">
              Track your order status, payment status, and item breakdowns.
            </p>
          </div>
          <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs sm:h-9 sm:px-3" asChild>
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </div>

        {feedback && (
          <div
            role="status"
            className={`mb-6 flex items-start gap-3 rounded-xl border p-4 text-sm ${
              feedback.type === "success"
                ? "border-forest-200 bg-forest-50 text-forest-900"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {authLoading || (isAuthenticated && isLoading) ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        ) : !isAuthenticated ? (
          <Card className="mx-auto max-w-lg text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-forest-50 text-primary ring-1 ring-forest-200">
                <Package className="h-6 w-6" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl">
                Sign in to view your orders
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Your order history is private to your customer account.
              </p>
            </CardContent>
            <CardFooter className="justify-center gap-3">
              <Button asChild>
                <Link href="/sign-in?callbackUrl=/account/orders">Sign In</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/shop">Browse Shop</Link>
              </Button>
            </CardFooter>
          </Card>
        ) : error ? (
          <Card className="mx-auto max-w-lg border-red-200 text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl text-red-700">
                Could not load orders
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{error}</p>
            </CardContent>
            <CardFooter className="justify-center">
              <Button onClick={() => void loadOrders()}>Try Again</Button>
            </CardFooter>
          </Card>
        ) : orders.length === 0 ? (
          <Card className="mx-auto max-w-lg text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-forest-50 text-forest-700 ring-1 ring-forest-200">
                <Package className="h-6 w-6" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl">
                No orders yet
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                When you place an order, it will appear here with full details
                and tracking status.
              </p>
            </CardContent>
            <CardFooter className="justify-center">
              <Button asChild>
                <Link href="/shop">Start Shopping</Link>
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {orders.map((order) => {
              const isExpanded = expandedOrderId === order._id;
              const itemCount = order.items.reduce(
                (sum, item) => sum + item.quantity,
                0,
              );

              return (
                <Card
                  key={order._id}
                  className="overflow-hidden transition-shadow hover:shadow-card-hover"
                >
                  <CardHeader className="p-3.5 pb-2.5 sm:p-6 sm:pb-3">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center sm:gap-3">
                      <div className="min-w-0">
                        <CardTitle className="break-all text-sm font-semibold sm:text-lg">
                          Order #{order._id}
                        </CardTitle>
                        <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums sm:mt-1 sm:text-xs">
                          {new Date(order.createdAt).toLocaleString("en-US", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}{" "}
                          · {itemCount} {itemCount === 1 ? "item" : "items"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <Badge
                          variant={getOrderStatusVariant(order.status)}
                          className="text-[10px] capitalize sm:text-xs"
                        >
                          {order.status.replaceAll("_", " ")}
                        </Badge>
                        <Badge
                          variant={getPaymentStatusVariant(order.paymentStatus)}
                          className="text-[10px] capitalize sm:text-xs"
                        >
                          Payment: {order.paymentStatus}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] sm:text-xs">
                          {order.paymentProvider === "sslcommerz"
                            ? "SSLCommerz (Sandbox)"
                            : "COD"}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 p-3.5 pt-0 sm:space-y-4 sm:p-6 sm:pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs sm:gap-3 sm:pt-3.5 sm:text-sm">
                      <span className="text-sm font-bold text-primary tabular-nums sm:text-base">
                        Total: {formatCurrency(order.total)}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <PaymentNowButton order={order} />
                        {canCancelOrder(order) && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCancelTarget(order)}
                            className="h-8 border-red-200 px-2.5 text-xs text-red-700 hover:bg-red-50 hover:text-red-800 sm:h-9 sm:px-3"
                          >
                            <XCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            Cancel Order
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2.5 text-xs sm:h-9 sm:px-3"
                          onClick={() =>
                            setExpandedOrderId(isExpanded ? null : order._id)
                          }
                        >
                          {isExpanded ? <ChevronUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <ChevronDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                          {isExpanded ? "Hide Details" : "View Details"}
                        </Button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="space-y-3 rounded-xl border border-border/70 bg-background/60 p-3 sm:space-y-4 sm:p-5">
                        {/* Delivery Address */}
                        <div className="text-xs sm:text-sm">
                          <h3 className="mb-1 font-semibold text-foreground sm:mb-1.5">
                            Delivery Address
                          </h3>
                          <p className="font-medium text-foreground">
                            {[order.address.firstName, order.address.lastName]
                              .filter(Boolean)
                              .join(" ")}
                          </p>
                          <p className="text-muted-foreground">
                            {order.address.street}
                          </p>
                          <p className="text-muted-foreground">
                            {[
                              order.address.city,
                              order.address.state,
                              order.address.zipCode,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                          <p className="text-muted-foreground">
                            {order.address.country}
                          </p>
                          {order.address.phone && (
                            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                              Phone: {order.address.phone}
                            </p>
                          )}
                        </div>

                        <Separator />

                        {/* Items */}
                        <div>
                          <h3 className="mb-2 text-sm font-semibold text-foreground">
                            Items
                          </h3>
                          <div className="space-y-2 text-sm tabular-nums">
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
                                    {item.quantity} ×{" "}
                                    {formatCurrency(item.price)}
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

                        {/* Price Breakdown */}
                        <div className="space-y-1.5 text-sm tabular-nums">
                          <div className="flex justify-between text-muted-foreground">
                            <span>Subtotal</span>
                            <span className="text-foreground">
                              {formatCurrency(order.subtotal)}
                            </span>
                          </div>
                          <div className="flex justify-between text-muted-foreground">
                            <span>Discount</span>
                            <span className="text-primary">
                              -{formatCurrency(order.discount)}
                            </span>
                          </div>
                          <div className="flex justify-between text-muted-foreground">
                            <span>Tax</span>
                            <span className="text-foreground">
                              {formatCurrency(order.tax)}
                            </span>
                          </div>
                          <div className="flex justify-between text-muted-foreground">
                            <span>Delivery charge</span>
                            <span className="text-foreground">
                              {formatCurrency(order.shippingFee)}
                            </span>
                          </div>
                          <Separator />
                          <div className="flex justify-between font-bold text-foreground">
                            <span>Total</span>
                            <span className="text-primary">
                              {formatCurrency(order.total)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      {/* Cancel Confirmation Dialog */}
      <Dialog
        open={cancelTarget !== null}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              Cancel Order
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel order{" "}
              <span className="break-all font-medium text-foreground">
                #{cancelTarget?._id}
              </span>
              ? Stock will be restored automatically.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setCancelTarget(null)}
              disabled={isCancelling}
            >
              Keep Order
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleConfirmCancel()}
              disabled={isCancelling}
            >
              {isCancelling && <Loader2 className="animate-spin" />}
              Confirm Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
