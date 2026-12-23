"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CreditCard,
  Loader2,
  MapPin,
  ShieldCheck,
  ShoppingCart,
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
import { toast } from "@/components/ui/use-toast";
import {
  calculateSummaryEstimate,
  fetchActiveProductsMap,
  formatCurrency,
  getApiErrorMessage,
  getFirstValidImageUrl,
  type Address,
  type Cart,
  type CheckoutResponse,
  type PaymentProvider,
  type ProductSummary,
} from "@/lib/cart-checkout";
import {
  createSandboxPaymentFlow,
  saveSandboxPaymentFlow,
} from "@/lib/payment-flow";
import { initiateSandboxPayment } from "@/lib/payment-api";

export default function CheckoutPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [cart, setCart] = useState<Cart | null>(null);
  const [productsById, setProductsById] = useState<Map<string, ProductSummary>>(
    () => new Map(),
  );
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [paymentProvider, setPaymentProvider] =
    useState<PaymentProvider>("sslcommerz");

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submissionStarted = useRef(false);

  const loadCheckoutData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [cartData, productsMap, addressList] = await Promise.all([
        api.get<Cart | null>("/api/carts", { cache: "no-store" }),
        fetchActiveProductsMap(),
        api.get<Address[]>("/api/addresses", { cache: "no-store" }),
      ]);
      setCart(cartData);
      setProductsById(productsMap);
      const safeAddresses = Array.isArray(addressList) ? addressList : [];
      setAddresses(safeAddresses);

      const defaultAddr =
        safeAddresses.find((addr) => addr.isDefault) ?? safeAddresses[0];
      setSelectedAddressId((prev) => {
        if (prev && safeAddresses.some((addr) => addr._id === prev)) {
          return prev;
        }
        return defaultAddr?._id ?? "";
      });
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to load checkout details right now."),
      );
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
      api.get<Address[]>("/api/addresses", { cache: "no-store" }),
    ])
      .then(([cartData, productsMap, addressList]) => {
        if (cancelled) return;
        setCart(cartData);
        setProductsById(productsMap);
        const safeAddresses = Array.isArray(addressList) ? addressList : [];
        setAddresses(safeAddresses);

        const defaultAddr =
          safeAddresses.find((addr) => addr.isDefault) ?? safeAddresses[0];
        setSelectedAddressId((prev) => {
          if (prev && safeAddresses.some((addr) => addr._id === prev)) {
            return prev;
          }
          return defaultAddr?._id ?? "";
        });
        setError(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          getApiErrorMessage(err, "Unable to load checkout details right now."),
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

  const canPlaceOrder =
    items.length > 0 &&
    !summary.hasUnavailableItems &&
    selectedAddressId.length > 0 &&
    !isSubmitting;

  const handlePlaceOrder = async () => {
    if (submissionStarted.current) return;
    if (!selectedAddressId) {
      toast({
        title: "Delivery address required",
        description: "Select a delivery address before placing your order.",
        variant: "destructive",
      });
      return;
    }

    submissionStarted.current = true;
    setIsSubmitting(true);
    let orderIds: string[] = [];
    try {
      // Never send prices, discounts, tax, or totals — backend is authoritative.
      const result = await api.post<
        CheckoutResponse,
        { paymentProvider: PaymentProvider; addressId: string }
      >("/api/checkout", {
        paymentProvider,
        addressId: selectedAddressId,
      });

      orderIds = (result.orders ?? [])
        .map((order) => order.orderId)
        .filter((id): id is string => Boolean(id));

      if (orderIds.length === 0) {
        throw new Error(
          "The checkout response did not contain an order ID. Contact support before retrying.",
        );
      }

      if (paymentProvider === "cod") {
        router.push(
          `/checkout/success?orderIds=${encodeURIComponent(orderIds.join(","))}`,
        );
        return;
      }

      const flow = createSandboxPaymentFlow(orderIds);
      saveSandboxPaymentFlow(window.sessionStorage, flow);
      try {
        const initiation = await initiateSandboxPayment(flow.activeOrderId);
        saveSandboxPaymentFlow(window.sessionStorage, {
          ...flow,
          transactionId: initiation.transactionId,
        });
        window.location.assign(initiation.checkoutUrl);
      } catch {
        toast({
          title: "Payment setup failed",
          description: "Your order was created, but payment could not be started.",
          variant: "destructive",
        });
        router.push(
          `/checkout/payment/failure?orderId=${encodeURIComponent(flow.activeOrderId)}&reason=initiation`,
        );
      }
    } catch (err) {
      if (orderIds.length > 0) {
        router.push(
          `/checkout/payment/failure?orderId=${encodeURIComponent(orderIds[0]!)}&reason=initiation`,
        );
        return;
      }
      toast({
        title: "Unable to place order",
        description: getApiErrorMessage(
          err,
          "Could not place your order. Please verify your cart and try again.",
        ),
        variant: "destructive",
      });
      submissionStarted.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />

      <main className="gb-container flex-1 py-8 sm:py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Checkout
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Select your delivery address and payment method to complete your
              order.
            </p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/cart">Back to Cart</Link>
          </Button>
        </div>

        {authLoading || (isAuthenticated && isLoading) ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Skeleton className="h-48 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
            </div>
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        ) : !isAuthenticated ? (
          <Card className="mx-auto max-w-lg text-center">
            <CardHeader>
              <CardTitle className="font-display text-2xl">
                Sign in to check out
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Please sign in with your customer account to select a saved
                delivery address and place your order.
              </p>
            </CardContent>
            <CardFooter className="justify-center gap-3">
              <Button asChild>
                <Link href="/sign-in?callbackUrl=/checkout">Sign In</Link>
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
                Could not load checkout
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{error}</p>
            </CardContent>
            <CardFooter className="justify-center gap-3">
              <Button onClick={() => void loadCheckoutData()}>Try Again</Button>
              <Button variant="outline" asChild>
                <Link href="/cart">Back to Cart</Link>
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
                Add items to your cart before proceeding to checkout.
              </p>
            </CardContent>
            <CardFooter className="justify-center">
              <Button asChild>
                <Link href="/shop">Browse Shop</Link>
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-3">
            {/* Left column: Address & Payment Method */}
            <div className="space-y-6 lg:col-span-2">
              {/* Delivery Address */}
              <Card>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest-50 text-primary">
                      <MapPin className="h-4.5 w-4.5" aria-hidden="true" />
                    </div>
                    <CardTitle className="font-display text-xl">
                      Delivery Address
                    </CardTitle>
                  </div>
                  <Button variant="link" size="sm" asChild>
                    <Link href="/account/addresses">Manage Addresses</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  {addresses.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-forest-200 bg-forest-50/40 p-6 text-center">
                      <p className="mb-4 text-sm text-muted-foreground">
                        You do not have any saved delivery addresses yet. Add an
                        address in your account before placing an order.
                      </p>
                      <Button variant="outline" size="sm" asChild>
                        <Link href="/account/addresses">
                          Add Delivery Address
                        </Link>
                      </Button>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {addresses.map((address) => {
                        const isSelected = selectedAddressId === address._id;
                        return (
                          <button
                            key={address._id}
                            type="button"
                            onClick={() => setSelectedAddressId(address._id)}
                            className={`rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                              isSelected
                                ? "border-primary bg-forest-50/70 ring-1 ring-primary"
                                : "border-border bg-white hover:border-forest-300"
                            }`}
                          >
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold capitalize text-foreground">
                                {address.label}
                              </span>
                              {address.isDefault && (
                                <Badge variant="secondary">Default</Badge>
                              )}
                            </div>
                            <p className="text-sm font-medium text-foreground">
                              {address.firstName} {address.lastName}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {address.street}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {address.city}, {address.state} {address.zipCode}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {address.country}
                            </p>
                            <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                              Phone: {address.phone}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Payment Method */}
              <Card>
                <CardHeader>
                  <CardTitle className="font-display text-xl">
                    Payment Method
                  </CardTitle>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Choose cash on delivery or pay online. Only online orders
                    that remain unpaid for one hour are automatically cancelled.
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <button
                    type="button"
                    aria-pressed={paymentProvider === "sslcommerz"}
                    onClick={() => setPaymentProvider("sslcommerz")}
                    className={`w-full rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      paymentProvider === "sslcommerz"
                        ? "border-primary bg-forest-50/70 ring-1 ring-primary"
                        : "border-border bg-white hover:border-forest-300"
                    }`}
                  >
                    <span className="flex items-start gap-3">
                      <CreditCard
                        className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span className="flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            Online payment (SSLCommerz)
                          </span>
                          <Badge variant="secondary">Sandbox / Test Mode</Badge>
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          Complete payment within one hour to keep the order.
                        </span>
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={paymentProvider === "cod"}
                    onClick={() => setPaymentProvider("cod")}
                    className={`w-full rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      paymentProvider === "cod"
                        ? "border-primary bg-forest-50/70 ring-1 ring-primary"
                        : "border-border bg-white hover:border-forest-300"
                    }`}
                  >
                    <span className="flex items-start gap-3">
                      <ShoppingCart
                        className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span className="flex-1">
                        <span className="text-sm font-semibold text-foreground">
                          Cash on Delivery (COD)
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          Pay the delivery person when your order arrives. COD
                          orders are not cancelled by the online-payment timer.
                        </span>
                      </span>
                    </span>
                  </button>
                </CardContent>
              </Card>
            </div>

            {/* Right column: Order Summary */}
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="font-display text-xl">
                  Order Summary
                </CardTitle>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {summary.itemCount}{" "}
                  {summary.itemCount === 1 ? "item" : "items"}
                  {summary.storeCount > 1
                    ? ` across ${summary.storeCount} stores (split automatically)`
                    : ""}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
                  {items.map((item) => {
                    const product = productsById.get(item.productId);
                    const imageUrl = getFirstValidImageUrl(product?.images);
                    const unitPrice =
                      product?.discountPrice !== undefined &&
                      product.discountPrice < product.price
                        ? product.discountPrice
                        : product?.price;

                    return (
                      <div
                        key={item.productId}
                        className="flex items-center gap-3 text-sm"
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-forest-50/70">
                          {imageUrl ? (
                            <Image
                              src={imageUrl}
                              alt={product?.name ?? "Product image"}
                              width={48}
                              height={48}
                              unoptimized
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-[10px] font-medium text-forest-700/60">
                              N/A
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">
                            {product?.name ?? "Unavailable product"}
                          </p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            Qty: {item.quantity}
                          </p>
                        </div>
                        <span className="shrink-0 font-medium text-foreground tabular-nums">
                          {unitPrice !== undefined
                            ? formatCurrency(unitPrice * item.quantity)
                            : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <Separator />

                <div className="space-y-2 text-sm tabular-nums">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal (est.)</span>
                    <span className="font-medium text-foreground">
                      {formatCurrency(summary.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Discount (est.)</span>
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
                    <span>Delivery charge (est.)</span>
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
                </div>

                <div className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-forest-50/50 p-3 text-xs leading-relaxed text-muted-foreground">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    Authoritative pricing: your browser never sends prices or
                    totals. The server recalculates subtotal, discount, tax, and
                    delivery charges from the database.
                  </span>
                </div>

                {summary.hasUnavailableItems && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
                    Your cart contains unavailable or out-of-stock items. Return
                    to your cart to resolve them.
                  </div>
                )}
              </CardContent>
              <CardFooter>
                <Button
                  className="w-full"
                  size="lg"
                  disabled={!canPlaceOrder}
                  onClick={() => void handlePlaceOrder()}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="animate-spin" />
                      {paymentProvider === "cod"
                        ? "Placing COD Order..."
                        : "Starting Sandbox Payment..."}
                    </>
                  ) : paymentProvider === "cod" ? (
                    "Place COD Order"
                  ) : (
                    "Place Order (Sandbox / Test Mode)"
                  )}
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
