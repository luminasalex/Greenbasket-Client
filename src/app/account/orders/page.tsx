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
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
            <p className="text-sm text-gray-500 mt-1">
              Track your order status, payment status, and item breakdowns.
            </p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </div>

        {feedback && (
          <div
            role="status"
            className={`mb-6 flex items-start gap-3 rounded-lg border p-4 text-sm ${
              feedback.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {authLoading || (isAuthenticated && isLoading) ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full rounded-lg" />
            <Skeleton className="h-32 w-full rounded-lg" />
            <Skeleton className="h-32 w-full rounded-lg" />
          </div>
        ) : !isAuthenticated ? (
          <Card className="max-w-lg mx-auto text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
                <Package className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl">
                Sign in to view your orders
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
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
          <Card className="max-w-lg mx-auto text-center border-red-200">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                <AlertCircle className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl text-red-700">
                Could not load orders
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">{error}</p>
            </CardContent>
            <CardFooter className="justify-center">
              <Button onClick={() => void loadOrders()}>Try Again</Button>
            </CardFooter>
          </Card>
        ) : orders.length === 0 ? (
          <Card className="max-w-lg mx-auto text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                <Package className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl">No orders yet</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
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
          <div className="space-y-4">
            {orders.map((order) => {
              const isExpanded = expandedOrderId === order._id;
              const itemCount = order.items.reduce(
                (sum, item) => sum + item.quantity,
                0,
              );

              return (
                <Card key={order._id}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <CardTitle className="text-base sm:text-lg break-all">
                          Order #{order._id}
                        </CardTitle>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(order.createdAt).toLocaleString("en-US", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}{" "}
                          • {itemCount} {itemCount === 1 ? "item" : "items"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={getOrderStatusVariant(order.status)}
                          className="capitalize"
                        >
                          {order.status.replaceAll("_", " ")}
                        </Badge>
                        <Badge
                          variant={getPaymentStatusVariant(order.paymentStatus)}
                          className="capitalize"
                        >
                          Payment: {order.paymentStatus}
                        </Badge>
                        <Badge variant="secondary">
                          {order.paymentProvider === "sslcommerz"
                            ? "SSLCommerz (Sandbox)"
                            : "COD"}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-0 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                      <span className="font-bold text-green-700 text-base">
                        Total: {formatCurrency(order.total)}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <PaymentNowButton order={order} />
                        {canCancelOrder(order) && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCancelTarget(order)}
                            className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                          >
                            <XCircle />
                            Cancel Order
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setExpandedOrderId(isExpanded ? null : order._id)
                          }
                        >
                          {isExpanded ? <ChevronUp /> : <ChevronDown />}
                          {isExpanded ? "Hide Details" : "View Details"}
                        </Button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="space-y-4 pt-2">
                        <Separator />

                        {/* Delivery Address */}
                        <div className="text-sm">
                          <h3 className="font-semibold text-gray-900 mb-1">
                            Delivery Address
                          </h3>
                          <p className="text-gray-700">
                            {[order.address.firstName, order.address.lastName]
                              .filter(Boolean)
                              .join(" ")}
                          </p>
                          <p className="text-gray-600">
                            {order.address.street}
                          </p>
                          <p className="text-gray-600">
                            {[
                              order.address.city,
                              order.address.state,
                              order.address.zipCode,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                          <p className="text-gray-600">
                            {order.address.country}
                          </p>
                          {order.address.phone && (
                            <p className="text-gray-500 text-xs mt-0.5">
                              Phone: {order.address.phone}
                            </p>
                          )}
                        </div>

                        <Separator />

                        {/* Items */}
                        <div>
                          <h3 className="text-sm font-semibold text-gray-900 mb-2">
                            Items
                          </h3>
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
                                    {item.quantity} ×{" "}
                                    {formatCurrency(item.price)}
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

                        {/* Price Breakdown */}
                        <div className="space-y-1.5 text-sm">
                          <div className="flex justify-between text-gray-600">
                            <span>Subtotal</span>
                            <span className="text-gray-900">
                              {formatCurrency(order.subtotal)}
                            </span>
                          </div>
                          <div className="flex justify-between text-gray-600">
                            <span>Discount</span>
                            <span className="text-green-700">
                              -{formatCurrency(order.discount)}
                            </span>
                          </div>
                          <div className="flex justify-between text-gray-600">
                            <span>Tax</span>
                            <span className="text-gray-900">
                              {formatCurrency(order.tax)}
                            </span>
                          </div>
                          <div className="flex justify-between text-gray-600">
                            <span>Delivery charge</span>
                            <span className="text-gray-900">
                              {formatCurrency(order.shippingFee)}
                            </span>
                          </div>
                          <Separator />
                          <div className="flex justify-between font-bold text-gray-900">
                            <span>Total</span>
                            <span className="text-green-700">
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
            <DialogTitle>Cancel Order</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel order{" "}
              <span className="font-medium break-all">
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
