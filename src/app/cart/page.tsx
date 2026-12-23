"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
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
import { toast } from "@/components/ui/use-toast";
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
    try {
      const result = await api.put<CartMutationResponse, { quantity: number }>(
        `/api/carts/${productId}`,
        { quantity: newQuantity },
      );
      setCart(result.cart);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("greenbasket:cart-updated"));
      }
      toast({
        title: newQuantity === 0 ? "Item removed" : "Cart updated",
        description:
          newQuantity === 0
            ? "The item was removed from your cart."
            : "Cart quantity updated.",
      });
    } catch (err) {
      toast({
        title: "Unable to update cart",
        description: getApiErrorMessage(
          err,
          "Failed to update item quantity. Please try again.",
        ),
        variant: "destructive",
      });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemoveItem = async (productId: string) => {
    setBusyItemId(productId);
    try {
      const updatedCart = await api.del<Cart | null>(`/api/carts/${productId}`);
      setCart(updatedCart);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("greenbasket:cart-updated"));
      }
      toast({
        title: "Item removed",
        description: "The item was removed from your cart.",
      });
    } catch (err) {
      toast({
        title: "Unable to remove item",
        description: getApiErrorMessage(
          err,
          "Failed to remove item. Please try again.",
        ),
        variant: "destructive",
      });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleClearCart = async () => {
    setIsClearing(true);
    try {
      await api.del<{ cleared: boolean }>("/api/carts");
      setCart(null);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("greenbasket:cart-updated"));
      }
      toast({
        title: "Cart cleared",
        description: "Your cart has been cleared.",
      });
    } catch (err) {
      toast({
        title: "Unable to clear cart",
        description: getApiErrorMessage(
          err,
          "Failed to clear your cart. Please try again.",
        ),
        variant: "destructive",
      });
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />

      <main className="gb-container flex-1 py-5 sm:py-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-8 sm:gap-4">
          <div>
            <h1 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Shopping Cart
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground sm:mt-1.5 sm:text-sm">
              Review your items before proceeding to checkout.
            </p>
          </div>
          {isAuthenticated && items.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleClearCart()}
              disabled={isClearing || busyItemId !== null}
              className="h-8 border-red-200 px-2.5 text-xs text-red-700 hover:bg-red-50 hover:text-red-800 sm:h-9 sm:px-3"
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

        {authLoading || (isAuthenticated && isLoading) ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <Skeleton className="h-36 w-full rounded-xl" />
              <Skeleton className="h-36 w-full rounded-xl" />
            </div>
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        ) : !isAuthenticated ? (
          <Card className="mx-auto max-w-lg text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-forest-50 text-primary ring-1 ring-forest-200">
                <ShoppingCart className="h-6 w-6" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl">
                Sign in to view your cart
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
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
          <Card className="mx-auto max-w-lg border-red-200 text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl text-red-700">
                Could not load cart
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{error}</p>
            </CardContent>
            <CardFooter className="justify-center gap-3">
              <Button onClick={() => void loadCartData()}>Try Again</Button>
              <Button variant="outline" asChild>
                <Link href="/shop">Back to Shop</Link>
              </Button>
            </CardFooter>
          </Card>
        ) : items.length === 0 ? (
          <Card className="mx-auto max-w-lg text-center">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-forest-50 text-forest-700 ring-1 ring-forest-200">
                <ShoppingCart className="h-6 w-6" aria-hidden="true" />
              </div>
              <CardTitle className="font-display text-2xl">
                Your cart is empty
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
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
          <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-3 lg:gap-8">
            {/* Cart Items */}
            <div className="space-y-3 sm:space-y-4 lg:col-span-2">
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
                  <Card
                    key={item.productId}
                    className="overflow-hidden transition-shadow hover:shadow-card-hover"
                  >
                    <CardContent className="p-3 sm:p-5">
                      <div className="flex flex-row gap-3 sm:gap-4">
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-forest-50/70 sm:h-28 sm:w-28 sm:rounded-xl">
                          {imageUrl ? (
                            <Image
                              src={imageUrl}
                              alt={product?.name ?? "Product image"}
                              width={112}
                              height={112}
                              unoptimized
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-[10px] font-medium text-forest-700/60 sm:text-xs">
                              No image
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2 sm:gap-3">
                            <div className="min-w-0">
                              {product ? (
                                <Link
                                  href={`/product/${product.slug}`}
                                  className="line-clamp-2 text-sm font-semibold leading-snug text-foreground transition-colors hover:text-primary sm:text-base"
                                >
                                  {product.name}
                                </Link>
                              ) : (
                                <p className="text-sm font-semibold text-foreground sm:text-base">
                                  Unavailable product
                                </p>
                              )}
                              <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums sm:mt-1 sm:text-xs">
                                {product
                                  ? `${product.unit} · ${product.stock} in stock`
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
                              className="h-7 w-7 shrink-0 text-muted-foreground hover:bg-red-50 hover:text-red-600 sm:h-9 sm:w-9"
                            >
                              {busyItemId === item.productId ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin sm:h-4 sm:w-4" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              )}
                            </Button>
                          </div>

                          {(isUnavailable || exceedsStock) && (
                            <div className="mt-1.5 sm:mt-2.5">
                              <Badge variant="destructive" className="text-[10px] sm:text-xs">
                                {isUnavailable
                                  ? "Currently unavailable — remove to checkout"
                                  : `Only ${product.stock} left in stock`}
                              </Badge>
                            </div>
                          )}

                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 sm:mt-4 sm:gap-4 sm:pt-3.5">
                            {/* Quantity controls */}
                            <div className="inline-flex items-center rounded-lg border border-input bg-white p-0.5">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 rounded-md sm:h-8 sm:w-8"
                                onClick={() =>
                                  void handleUpdateQuantity(
                                    item.productId,
                                    item.quantity - 1,
                                  )
                                }
                                disabled={isBusy || item.quantity <= 1}
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                              </Button>
                              <span className="min-w-[2rem] text-center text-xs font-semibold tabular-nums sm:min-w-[2.5rem] sm:text-sm">
                                {item.quantity}
                              </span>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 rounded-md sm:h-8 sm:w-8"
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
                                <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                              </Button>
                            </div>

                            {/* Live price display */}
                            <div className="text-right tabular-nums">
                              {effectiveUnitPrice !== undefined ? (
                                <>
                                  <div className="flex items-baseline justify-end gap-1.5 sm:gap-2">
                                    {hasDiscount && (
                                      <span className="text-[10px] text-muted-foreground line-through sm:text-xs">
                                        {formatCurrency(product.price)}
                                      </span>
                                    )}
                                    <span className="text-[10px] text-muted-foreground sm:text-xs">
                                      {formatCurrency(effectiveUnitPrice)} each
                                    </span>
                                  </div>
                                  <p className="text-sm font-bold text-primary sm:text-base">
                                    {formatCurrency(
                                      effectiveUnitPrice * item.quantity,
                                    )}
                                  </p>
                                </>
                              ) : (
                                <p className="text-[11px] text-muted-foreground sm:text-xs">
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
            <Card className="lg:sticky lg:top-28 lg:border-forest-200/70 lg:shadow-soft">
              <CardHeader className="p-4 pb-3 sm:p-6 sm:pb-6">
                <CardTitle className="font-display text-lg sm:text-xl">
                  Order Summary
                </CardTitle>
                <p className="text-[11px] text-muted-foreground tabular-nums sm:text-xs">
                  Estimated from live product prices ({summary.itemCount}{" "}
                  {summary.itemCount === 1 ? "item" : "items"})
                </p>
              </CardHeader>
              <CardContent className="space-y-2.5 p-4 pt-0 text-xs tabular-nums sm:space-y-3 sm:p-6 sm:pt-0 sm:text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="font-medium text-foreground">
                    {formatCurrency(summary.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Discount</span>
                  <span className="font-medium text-primary">
                    -{formatCurrency(summary.discount)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Tax (5% est.)</span>
                  <span className="font-medium text-foreground">
                    {formatCurrency(summary.tax)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>
                    Delivery charge
                    {summary.storeCount > 0
                      ? ` (${summary.storeCount} ${
                          summary.storeCount === 1 ? "store" : "stores"
                        })`
                      : ""}
                  </span>
                  <span className="font-medium text-foreground">
                    {formatCurrency(summary.deliveryCharge)}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between text-base font-bold text-foreground">
                  <span>Estimated Total</span>
                  <span className="text-primary">
                    {formatCurrency(summary.total)}
                  </span>
                </div>

                <p className="pt-1 text-xs leading-relaxed text-muted-foreground">
                  Final prices, discounts, tax, and delivery charges are
                  recalculated and confirmed by the server when you place your
                  order.
                </p>

                {summary.hasUnavailableItems && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
                    Some items in your cart are unavailable or exceed available
                    stock. Please update or remove them before checking out.
                  </div>
                )}
              </CardContent>
              <CardFooter className="flex flex-col gap-2.5">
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
