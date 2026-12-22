"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Banknote,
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
    useState<PaymentProvider>("cod");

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
        toast({
          title: "Order placed",
          description: "Your order was placed successfully.",
        });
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
      if (orderIds.length > 0 && paymentProvider === "sslcommerz") {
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
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Checkout</h1>
            <p className="text-sm text-gray-500 mt-1">
              Select your delivery address and payment method to complete your
              order.
            </p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/cart">Back to Cart</Link>
          </Button>
        </div>

        {authLoading || (isAuthenticated && isLoading) ? (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-48 w-full rounded-lg" />
              <Skeleton className="h-44 w-full rounded-lg" />
            </div>
            <Skeleton className="h-80 w-full rounded-lg" />
          </div>
        ) : !isAuthenticated ? (
          <Card className="max-w-lg mx-auto text-center">
            <CardHeader>
              <CardTitle className="text-xl">Sign in to check out</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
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
          <Card className="max-w-lg mx-auto text-center border-red-200">
            <CardHeader>
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                <AlertCircle className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl text-red-700">
                Could not load checkout
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">{error}</p>
            </CardContent>
            <CardFooter className="justify-center gap-3">
              <Button onClick={() => void loadCheckoutData()}>Try Again</Button>
              <Button variant="outline" asChild>
                <Link href="/cart">Back to Cart</Link>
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
          <div className="grid lg:grid-cols-3 gap-6 items-start">
            {/* Left column: Address & Payment Method */}
            <div className="lg:col-span-2 space-y-6">
              {/* Delivery Address */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-green-600" />
                    <CardTitle className="text-xl">Delivery Address</CardTitle>
                  </div>
                  <Button variant="link" size="sm" asChild>
                    <Link href="/account/addresses">Manage Addresses</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  {addresses.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-gray-300 p-6 text-center">
                      <p className="text-sm text-gray-600 mb-3">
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
                    <div className="grid sm:grid-cols-2 gap-3">
                      {addresses.map((address) => {
                        const isSelected = selectedAddressId === address._id;
                        return (
                          <button
                            key={address._id}
                            type="button"
                            onClick={() => setSelectedAddressId(address._id)}
                            className={`text-left rounded-lg border p-4 transition-colors ${
                              isSelected
                                ? "border-green-600 bg-green-50 ring-1 ring-green-600"
                                : "border-gray-200 bg-white hover:border-green-300"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span className="text-sm font-semibold capitalize text-gray-900">
                                {address.label}
                              </span>
                              {address.isDefault && (
                                <Badge variant="secondary">Default</Badge>
                              )}
                            </div>
                            <p className="text-sm font-medium text-gray-800">
                              {address.firstName} {address.lastName}
                            </p>
                            <p className="text-xs text-gray-600 mt-0.5">
                              {address.street}
                            </p>
                            <p className="text-xs text-gray-600">
                              {address.city}, {address.state} {address.zipCode}
                            </p>
                            <p className="text-xs text-gray-600">
                              {address.country}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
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
                  <CardTitle className="text-xl">Payment Method</CardTitle>
                  <p className="text-xs text-gray-500">
                    Choose how you would like to pay for your order.
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setPaymentProvider("cod")}
                    className={`w-full text-left rounded-lg border p-4 flex items-start gap-3 transition-colors ${
                      paymentProvider === "cod"
                        ? "border-green-600 bg-green-50 ring-1 ring-green-600"
                        : "border-gray-200 bg-white hover:border-green-300"
                    }`}
                  >
                    <Banknote className="h-5 w-5 text-green-700 mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-gray-900">
                          Cash on Delivery (COD)
                        </span>
                        <Badge variant="outline">Pay on Arrival</Badge>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        Pay in cash when your groceries arrive at your delivery
                        address. Stores that do not accept COD will be validated
                        by the server.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setPaymentProvider("sslcommerz")}
                    className={`w-full text-left rounded-lg border p-4 flex items-start gap-3 transition-colors ${
                      paymentProvider === "sslcommerz"
                        ? "border-green-600 bg-green-50 ring-1 ring-green-600"
                        : "border-gray-200 bg-white hover:border-green-300"
                    }`}
                  >
                    <CreditCard className="h-5 w-5 text-green-700 mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-gray-900">
                          SSLCommerz
                        </span>
                        <Badge variant="secondary">Sandbox / Test Mode</Badge>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        Online payment option in Sandbox/Test Mode only. Live
                        payments are not supported.
                      </p>
                    </div>
                  </button>
                </CardContent>
              </Card>

            </div>

            {/* Right column: Order Summary */}
            <Card className="sticky top-6">
              <CardHeader>
                <CardTitle className="text-xl">Order Summary</CardTitle>
                <p className="text-xs text-gray-500">
                  {summary.itemCount}{" "}
                  {summary.itemCount === 1 ? "item" : "items"}
                  {summary.storeCount > 1
                    ? ` across ${summary.storeCount} stores (split automatically)`
                    : ""}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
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
                        <div className="h-12 w-12 shrink-0 rounded overflow-hidden bg-gray-100 flex items-center justify-center">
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
                            <span className="text-[10px] text-gray-400">
                              N/A
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">
                            {product?.name ?? "Unavailable product"}
                          </p>
                          <p className="text-xs text-gray-500">
                            Qty: {item.quantity}
                          </p>
                        </div>
                        <span className="font-medium text-gray-900 shrink-0">
                          {unitPrice !== undefined
                            ? formatCurrency(unitPrice * item.quantity)
                            : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <Separator />

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal (est.)</span>
                    <span className="font-medium text-gray-900">
                      {formatCurrency(summary.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Discount (est.)</span>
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
                    <span>Delivery charge (est.)</span>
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
                </div>

                <div className="flex items-start gap-2 rounded-md bg-gray-100 p-3 text-xs text-gray-600">
                  <ShieldCheck className="h-4 w-4 text-green-700 shrink-0 mt-0.5" />
                  <span>
                    Authoritative pricing: your browser never sends prices or
                    totals. The server recalculates subtotal, discount, tax, and
                    delivery charges from the database.
                  </span>
                </div>

                {summary.hasUnavailableItems && (
                  <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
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
                      {paymentProvider === "sslcommerz"
                        ? "Starting Sandbox Payment..."
                        : "Placing Order..."}
                    </>
                  ) : paymentProvider === "sslcommerz" ? (
                    "Place Order (Sandbox / Test Mode)"
                  ) : (
                    "Place Order (Cash on Delivery)"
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
