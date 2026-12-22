"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import {
  calculateSummaryEstimate,
  fetchActiveProductsMap,
  formatCurrency,
  getApiErrorMessage,
  getFirstValidImageUrl,
  type Cart,
  type CartMutationResponse,
  type ProductSummary,
} from "@/lib/cart-checkout";

export default function CartPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [productsById, setProductsById] = useState<Map<string, ProductSummary>>(
    () => new Map(),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);

  const loadCartData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [cartData, productsMap] = await Promise.all([
        api.get<Cart | null>("/api/carts", { cache: "no-store" }),
        fetchActiveProductsMap(),
      ]);
      setCart(cartData);
      setProductsById(productsMap);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your cart right now."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    let cancelled = false;
    Promise.all([
      api.get<Cart | null>("/api/carts", { cache: "no-store" }),
      fetchActiveProductsMap(),
    ])
      .then(([cartData, productsMap]) => {
        if (cancelled) return;
        setCart(cartData);
        setProductsById(productsMap);
        setError(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          getApiErrorMessage(err, "Unable to load your cart right now."),
        );
        setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated]);

  const items = useMemo(() => cart?.items ?? [], [cart]);
  const summary = useMemo(
    () => calculateSummaryEstimate(items, productsById),
    [items, productsById],
  );

  const handleUpdateQuantity = async (
    productId: string,
    newQuantity: number,
  ) => {
    if (newQuantity < 0) return;
    setBusyItemId(productId);
    setFeedback(null);
    try {
      const result = await api.put<CartMutationResponse, { quantity: number }>(
        `/api/carts/${productId}`,
        { quantity: newQuantity },
      );
      setCart(result.cart);
      setFeedback({
        type: "success",
        message:
          newQuantity === 0
            ? "Item removed from your cart."
            : "Cart quantity updated.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(
          err,
          "Failed to update item quantity. Please try again.",
        ),
      });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemoveItem = async (productId: string) => {
    setBusyItemId(productId);
    setFeedback(null);
    try {
      const updatedCart = await api.del<Cart | null>(`/api/carts/${productId}`);
      setCart(updatedCart);
      setFeedback({
        type: "success",
        message: "Item removed from your cart.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(
          err,
          "Failed to remove item. Please try again.",
        ),
      });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleClearCart = async () => {
    setIsClearing(true);
    setFeedback(null);
    try {
      await api.del<{ cleared: boolean }>("/api/carts");
      setCart(null);
      setFeedback({
        type: "success",
        message: "Your cart has been cleared.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(
          err,
          "Failed to clear your cart. Please try again.",
        ),
      });
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Shopping Cart</h1>
            <p className="text-sm text-gray-500 mt-1">
              Review your items before proceeding to checkout.
            </p>
          </div>
          {isAuthenticated && items.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleClearCart()}
              disabled={isClearing || busyItemId !== null}
              className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
            >
              {isClearing ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Trash2 />
              )}
              Clear Cart
            </Button>
          )}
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
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <Skeleton className="h-32 w-full rounded-lg" />
              <Skeleton className="h-32 w-full rounded-lg" />
            </div>
            <Skeleton className="h-72 w-full rounded-lg" />
          </div>
        ) : !isAuthenticated ? (
          <Card className="max-w-lg mx-auto text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
                <ShoppingCart className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl">Sign in to view your cart</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Your shopping cart is tied to your customer account so we can
                keep your items and prices synchronized securely.
              </p>
            </CardContent>
            <CardFooter className="justify-center gap-3">
              <Button asChild>
                <Link href="/sign-in?callbackUrl=/cart">Sign In</Link>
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
                Could not load cart
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">{error}</p>
            </CardContent>
            <CardFooter className="justify-center gap-3">
              <Button onClick={() => void loadCartData()}>Try Again</Button>
              <Button variant="outline" asChild>
                <Link href="/shop">Back to Shop</Link>
              </Button>
            </CardFooter>
          </Card>
        ) : items.length === 0 ? (
          <Card className="max-w-lg mx-auto text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                <ShoppingCart className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl">Your cart is empty</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Add fresh groceries from our catalog to get started.
              </p>
            </CardContent>
            <CardFooter className="justify-center">
              <Button asChild>
                <Link href="/shop">Start Shopping</Link>
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6 items-start">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => {
                const product = productsById.get(item.productId);
                const imageUrl = getFirstValidImageUrl(product?.images);
                const isBusy = busyItemId === item.productId || isClearing;
                const isUnavailable = !product || !product.isActive;
                const exceedsStock =
                  product !== undefined && item.quantity > product.stock;
                const hasDiscount =
                  product?.discountPrice !== undefined &&
                  product.discountPrice < product.price;
                const effectiveUnitPrice = hasDiscount
                  ? (product.discountPrice ?? product.price)
                  : product?.price;

                return (
                  <Card key={item.productId}>
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="w-full sm:w-28 h-28 shrink-0 rounded-md overflow-hidden bg-gray-100 flex items-center justify-center">
                          {imageUrl ? (
                            <Image
                              src={imageUrl}
                              alt={product?.name ?? "Product image"}
                              width={112}
                              height={112}
                              unoptimized
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xs text-gray-400">
                              No image
                            </span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              {product ? (
                                <Link
                                  href={`/product/${product.slug}`}
                                  className="text-base font-semibold text-gray-900 hover:text-green-700 transition-colors line-clamp-2"
                                >
                                  {product.name}
                                </Link>
                              ) : (
                                <p className="text-base font-semibold text-gray-900">
                                  Unavailable product
                                </p>
                              )}
                              <p className="text-xs text-gray-500 mt-1">
                                {product
                                  ? `Unit: ${product.unit} • ${product.stock} in stock`
                                  : `Product ID: ${item.productId}`}
                              </p>
                            </div>

                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                void handleRemoveItem(item.productId)
                              }
                              disabled={isBusy}
                              aria-label="Remove item"
                              className="text-gray-400 hover:text-red-600 shrink-0"
                            >
                              {busyItemId === item.productId ? (
                                <Loader2 className="animate-spin" />
                              ) : (
                                <Trash2 />
                              )}
                            </Button>
                          </div>

                          {(isUnavailable || exceedsStock) && (
                            <div className="mt-2">
                              <Badge variant="destructive">
                                {isUnavailable
                                  ? "Currently unavailable — remove to checkout"
                                  : `Only ${product.stock} left in stock`}
                              </Badge>
                            </div>
                          )}

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                            {/* Quantity controls */}
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() =>
                                  void handleUpdateQuantity(
                                    item.productId,
                                    item.quantity - 1,
                                  )
                                }
                                disabled={isBusy || item.quantity <= 1}
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </Button>
                              <span className="min-w-[2.5rem] text-center text-sm font-medium">
                                {item.quantity}
                              </span>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() =>
                                  void handleUpdateQuantity(
                                    item.productId,
                                    item.quantity + 1,
                                  )
                                }
                                disabled={
                                  isBusy ||
                                  isUnavailable ||
                                  item.quantity >= product.stock
                                }
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </Button>
                            </div>

                            {/* Live price display */}
                            <div className="text-right">
                              {effectiveUnitPrice !== undefined ? (
                                <>
                                  <div className="flex items-baseline justify-end gap-2">
                                    {hasDiscount && (
                                      <span className="text-xs text-gray-400 line-through">
                                        {formatCurrency(product.price)}
                                      </span>
                                    )}
                                    <span className="text-sm text-gray-600">
                                      {formatCurrency(effectiveUnitPrice)} each
                                    </span>
                                  </div>
                                  <p className="text-base font-bold text-green-700">
                                    {formatCurrency(
                                      effectiveUnitPrice * item.quantity,
                                    )}
                                  </p>
                                </>
                              ) : (
                                <p className="text-sm text-gray-500">
                                  Price confirmed at checkout
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Summary Sidebar */}
            <Card className="sticky top-6">
              <CardHeader>
                <CardTitle className="text-xl">Order Summary</CardTitle>
                <p className="text-xs text-gray-500">
                  Estimated from live product prices ({summary.itemCount}{" "}
                  {summary.itemCount === 1 ? "item" : "items"})
                </p>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-medium text-gray-900">
                    {formatCurrency(summary.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Discount</span>
                  <span className="font-medium text-green-700">
                    -{formatCurrency(summary.discount)}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Tax (5% est.)</span>
                  <span className="font-medium text-gray-900">
                    {formatCurrency(summary.tax)}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>
                    Delivery charge
                    {summary.storeCount > 0
                      ? ` (${summary.storeCount} ${
                          summary.storeCount === 1 ? "store" : "stores"
                        })`
                      : ""}
                  </span>
                  <span className="font-medium text-gray-900">
                    {formatCurrency(summary.deliveryCharge)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between text-base font-bold text-gray-900">
                  <span>Estimated Total</span>
                  <span className="text-green-700">
                    {formatCurrency(summary.total)}
                  </span>
                </div>

                <p className="text-xs text-gray-500 pt-1">
                  Final prices, discounts, tax, and delivery charges are
                  recalculated and confirmed by the server when you place your
                  order.
                </p>

                {summary.hasUnavailableItems && (
                  <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    Some items in your cart are unavailable or exceed available
                    stock. Please update or remove them before checking out.
                  </div>
                )}
              </CardContent>
              <CardFooter className="flex flex-col gap-3">
                <Button
                  className="w-full"
                  size="lg"
                  disabled={summary.hasUnavailableItems || busyItemId !== null}
                  asChild={!summary.hasUnavailableItems && busyItemId === null}
                >
                  {summary.hasUnavailableItems || busyItemId !== null ? (
                    <span>Proceed to Checkout</span>
                  ) : (
                    <Link href="/checkout">Proceed to Checkout</Link>
                  )}
                </Button>
                <Button variant="outline" className="w-full" asChild>
                  <Link href="/shop">Continue Shopping</Link>
                </Button>
              </CardFooter>
            </Card>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
