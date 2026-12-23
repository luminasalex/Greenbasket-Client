"use client"

import * as React from "react"
import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, CheckCircle2, ShieldCheck, ShoppingBasket, Store, Tag, Truck, XCircle } from "lucide-react"
import { Navbar } from "@/components/ui/navbar"
import { Footer } from "@/components/ui/footer"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
import { api } from "@/lib/api"
import { toast } from "@/components/ui/use-toast"
import {
  formatCurrency,
  getApiErrorMessage,
  type CartMutationResponse,
} from "@/lib/cart-checkout"
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url"

interface Product {
  _id: string
  name: string
  slug: string
  price: number
  comparePrice?: number
  discountPrice?: number
  stock: number
  images: ImageUrl[]
  isFeatured: boolean
  unit: string
  description?: string
  storeId: string
  categoryId?: string
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [product, setProduct] = useState<Product | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [storeName, setStoreName] = useState<string | null>(null)
  const [categoryName, setCategoryName] = useState<string | null>(null)
  const [quantity, setQuantity] = useState("1")
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [cartAction, setCartAction] = useState<"add" | "buy" | null>(null)
  const { isAuthenticated, loading: authLoading } = useAuth()

  useEffect(() => {
    if (!id) return
    if (authLoading) return
    if (!isAuthenticated) {
      router.replace(
        `/sign-in?callbackUrl=${encodeURIComponent(`/product/${id}`)}`,
      )
      return
    }

    async function fetchProduct() {
      setIsLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/products/${id}`, {
          cache: "no-store",
          credentials: "include",
        })

        if (!res.ok) {
          if (res.status === 404) {
            setError("Product not found")
            setIsLoading(false)
            toast({
              title: "Product Not Found",
              description: "The requested product does not exist.",
              variant: "destructive",
            })
            return
          }
          throw new Error("Product fetch failed: " + res.status)
        }

        const data = await res.json()

        if (!data.success || !data.data) {
          throw new Error(data.error || "Unknown product fetch error")
        }

        setProduct(data.data)
        setActiveImageIndex(0)
        try {
          const store = await api.get<{ name: string }>(
            `/api/stores/${encodeURIComponent(data.data.storeId)}`,
            { cache: "no-store" },
          )
          setStoreName(store.name)
        } catch (storeError) {
          console.error("Failed to fetch product store:", storeError)
          setStoreName(null)
        }
        if (typeof data.data.categoryId === "string") {
          try {
            const category = await api.get<{ name: string }>(
              `/api/categories/${encodeURIComponent(data.data.categoryId)}`,
              { cache: "no-store" },
            )
            setCategoryName(category.name)
          } catch (categoryError) {
            console.error("Failed to fetch product category:", categoryError)
            setCategoryName(null)
          }
        }
        setIsLoading(false)
      } catch (err) {
        console.error("Failed to fetch product detail:", err)
        setError(
          err instanceof Error ? err.message : "Unknown error fetching product",
        )
        setIsLoading(false)
        toast({
          title: "Error",
          description: err instanceof Error ? err.message : "Failed to load product details",
          variant: "destructive",
        })
      }
    }

    fetchProduct()
  }, [authLoading, id, isAuthenticated, router])

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-4 py-16">
          <div className="rounded-xl border border-border/80 bg-white px-8 py-6 shadow-card">
            <p role="status" className="text-sm font-medium text-muted-foreground">
              {authLoading ? "Checking your session..." : "Redirecting to sign in..."}
            </p>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (!id || error) {
    const errorMessage = error ?? "Product ID is required"

    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-4 py-16">
          <div className="w-full max-w-md rounded-2xl border border-border/80 bg-white p-8 text-center shadow-card">
            <h1 className="font-display text-2xl font-semibold text-destructive">
              Error
            </h1>
            <p className="mt-2 mb-6 text-sm text-muted-foreground">
              {errorMessage}
            </p>
            <Button onClick={() => window.history.back()} variant="outline">
              Go Back
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="gb-container flex-1 py-4 sm:py-10">
          <div className="grid gap-4 sm:gap-8 lg:grid-cols-2">
            <div className="aspect-[4/3] animate-pulse rounded-xl bg-forest-100/70 sm:rounded-2xl" />
            <div className="space-y-3 rounded-xl border border-border/80 bg-white p-4 shadow-card sm:space-y-4 sm:rounded-2xl sm:p-8">
              <div className="h-7 w-2/3 animate-pulse rounded-lg bg-forest-100/70 sm:h-8" />
              <div className="h-4 w-1/3 animate-pulse rounded-lg bg-forest-100/70 sm:h-5" />
              <div className="h-20 w-full animate-pulse rounded-lg bg-forest-100/70 sm:h-24" />
              <p className="text-xs text-muted-foreground sm:text-sm">
                Loading product details...
              </p>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (!product) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-4 py-16">
          <div className="w-full max-w-md rounded-2xl border border-border/80 bg-white p-8 text-center shadow-card">
            <ShoppingBasket
              className="mx-auto mb-3 h-9 w-9 text-forest-700/60"
              aria-hidden="true"
            />
            <h1 className="font-display text-2xl font-semibold text-foreground">
              Product Not Found
            </h1>
            <p className="mt-2 mb-6 text-sm text-muted-foreground">
              The product you&apos;re looking for does not exist or is unavailable.
            </p>
            <Button onClick={() => window.history.back()} variant="outline">
              Go Back
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  const handleCartAction = async (buyNow: boolean) => {
    if (!isAuthenticated) {
      const callbackUrl = `/product/${encodeURIComponent(id)}`
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`)
      return
    }

    const requestedQuantity = Number(quantity)
    if (
      !Number.isSafeInteger(requestedQuantity) ||
      requestedQuantity < 1 ||
      requestedQuantity > product.stock
    ) {
      toast({
        title: "Invalid quantity",
        description: `Enter a quantity from 1 to ${product.stock}.`,
        variant: "destructive",
      })
      return
    }

    setCartAction(buyNow ? "buy" : "add")
    try {
      await api.post<
        CartMutationResponse,
        { productId: string; quantity: number }
      >("/api/carts", { productId: product._id, quantity: requestedQuantity })
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("greenbasket:cart-updated"))
      }

      if (buyNow) {
        router.push("/cart")
      } else {
        toast({
          title: "Added to cart",
          description: `${product.name} was added to your cart.`,
        })
      }
    } catch (err) {
      toast({
        title: "Unable to add product",
        description: getApiErrorMessage(err, "Please try again."),
        variant: "destructive",
      })
    } finally {
      setCartAction(null)
    }
  }

  const imageUrls = Array.isArray(product.images)
    ? product.images.filter(isHttpImageUrl)
    : []
  const primaryImageUrl = imageUrls[activeImageIndex] ?? imageUrls[0]
  const discountPercent =
    product.discountPrice !== undefined &&
    product.comparePrice !== undefined &&
    product.comparePrice > product.discountPrice
      ? Math.max(
          1,
          Math.round(
            ((product.comparePrice - product.discountPrice) / product.comparePrice) *
              100,
          ),
        )
      : undefined

  // Build price display
  let priceElement
  if (product.discountPrice !== undefined) {
    priceElement = (
      <>
        <span className="font-display text-2xl font-semibold text-primary tabular-nums sm:text-3xl">
          {formatCurrency(product.discountPrice)}
        </span>
        {product.comparePrice !== undefined && (
          <s className="text-sm text-muted-foreground line-through tabular-nums sm:text-lg">
            {formatCurrency(product.comparePrice)}
          </s>
        )}
        {discountPercent !== undefined && (
          <span className="rounded-md bg-destructive px-2 py-0.5 text-xs font-bold text-white">
            -{discountPercent}% OFF
          </span>
        )}
      </>
    )
  } else {
    priceElement = (
      <span className="font-display text-2xl font-semibold text-primary tabular-nums sm:text-3xl">
        {formatCurrency(product.price)}
      </span>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1 py-4 md:py-10">
        <div className="gb-container">
          <Link
            href="/shop"
            className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary md:mb-6 md:gap-1.5 md:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            Back to Shop
          </Link>

          <div className="grid items-start gap-4 sm:gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Product Image Gallery */}
            <div className="space-y-2.5 sm:space-y-3 lg:col-span-7">
              <div className="overflow-hidden rounded-xl border border-border/80 bg-white p-2 shadow-card sm:rounded-2xl sm:p-4 lg:shadow-soft">
                {primaryImageUrl ? (
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-forest-50/70 sm:rounded-xl">
                    <Image
                      src={primaryImageUrl}
                      alt={product.name}
                      fill
                      unoptimized
                      priority
                      sizes="(max-width: 1023px) 100vw, 58vw"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-lg bg-forest-50/70 text-forest-700/60 sm:rounded-xl">
                    <ShoppingBasket className="h-9 w-9 sm:h-10 sm:w-10" aria-hidden="true" />
                    <span className="text-xs font-medium sm:text-sm">
                      No image URLs available
                    </span>
                  </div>
                )}

                {imageUrls.length > 1 && (
                  <div className="mt-2 grid grid-cols-4 gap-2 sm:mt-3 sm:gap-3 md:grid-cols-5">
                    {imageUrls.map(function (img, idx) {
                      const isActive = idx === activeImageIndex
                      const thumbBorderClass = isActive
                        ? "border-primary ring-2 ring-primary/25"
                        : "border-border hover:border-forest-300"
                      return (
                        <button
                          key={`${img}-${idx}`}
                          type="button"
                          onClick={() => setActiveImageIndex(idx)}
                          aria-label={`View image ${idx + 1} of ${product.name}`}
                          aria-pressed={isActive}
                          className={
                            "relative aspect-square overflow-hidden rounded-md border bg-forest-50/50 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:rounded-lg " +
                            thumbBorderClass
                          }
                        >
                          <Image
                            src={img}
                            alt={product.name}
                            fill
                            unoptimized
                            sizes="(max-width: 639px) 22vw, 15vw"
                            className="object-cover"
                          />
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Product Details */}
            <div className="rounded-xl border border-border/80 bg-white p-4 shadow-card sm:rounded-2xl sm:p-7 lg:col-span-5 lg:shadow-soft">
              <h1 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {product.name}
              </h1>

              {product.unit && (
                <p className="mt-1 text-xs text-muted-foreground sm:mt-1.5 sm:text-sm">
                  {product.unit}
                </p>
              )}

              {/* Price */}
              <div className="mt-3 flex items-baseline gap-2.5 sm:mt-5 sm:gap-3">
                {priceElement}
              </div>

              {/* Stock Status */}
              <div
                className={
                  product.stock > 0
                    ? "mt-3 inline-flex items-center gap-1.5 rounded-lg border border-forest-200 bg-forest-50 px-2.5 py-1.5 text-xs font-medium text-forest-800 tabular-nums sm:mt-5 sm:gap-2 sm:px-3 sm:py-2 sm:text-sm"
                    : "mt-3 inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 sm:mt-5 sm:gap-2 sm:px-3 sm:py-2 sm:text-sm"
                }
              >
                {product.stock > 0 ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                )}
                <span>
                  {product.stock > 0
                    ? product.stock + " " + product.unit + " in stock"
                    : "Out of stock"}
                </span>
              </div>

              {/* Description */}
              {product.description && (
                <div className="mt-4 border-t border-border/70 pt-3.5 sm:mt-6 sm:pt-5">
                  <h2 className="text-xs font-semibold text-foreground sm:text-sm">
                    Description
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:mt-2 sm:text-sm">
                    {product.description}
                  </p>
                </div>
              )}

              {/* Metadata */}
              <div className="mt-4 space-y-2 border-t border-border/70 pt-3.5 text-xs sm:mt-6 sm:space-y-2.5 sm:pt-5 sm:text-sm">
                {product.categoryId && (
                  <div className="flex items-center gap-2 text-muted-foreground sm:gap-2.5">
                    <Tag className="h-3.5 w-3.5 shrink-0 text-forest-700 sm:h-4 sm:w-4" aria-hidden="true" />
                    <span>
                      Category:{" "}
                      <span className="font-medium text-foreground">
                        {categoryName ?? "Category information unavailable"}
                      </span>
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-muted-foreground sm:gap-2.5">
                  <Store className="h-3.5 w-3.5 shrink-0 text-forest-700 sm:h-4 sm:w-4" aria-hidden="true" />
                  <span>
                    Store:{" "}
                    <span className="font-medium text-foreground">
                      {storeName ?? "Store information unavailable"}
                    </span>
                  </span>
                </div>
              </div>

              {/* Cart actions */}
              <div className="mt-4 border-t border-border/70 pt-4 sm:mt-7 sm:pt-6">
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center gap-3 sm:block">
                    <label
                      htmlFor="product-quantity"
                      className="block text-xs font-medium text-foreground sm:mb-1.5 sm:text-sm"
                    >
                      Quantity
                    </label>
                    <input
                      id="product-quantity"
                      type="number"
                      min="1"
                      max={product.stock}
                      step="1"
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                      className="gb-field h-9 max-w-[6rem] tabular-nums sm:h-11 sm:max-w-[10rem]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                    <Button
                      variant="default"
                      size="lg"
                      className="h-10 px-3 text-xs sm:h-11 sm:px-6 sm:text-sm"
                      onClick={() => handleCartAction(false)}
                      disabled={
                        authLoading || cartAction !== null || product.stock <= 0
                      }
                    >
                      {cartAction === "add" ? "Adding..." : "Add to Cart"}
                    </Button>
                    <Button
                      variant="outline"
                      size="lg"
                      className="h-10 px-3 text-xs sm:h-11 sm:px-6 sm:text-sm"
                      onClick={() => handleCartAction(true)}
                      disabled={
                        authLoading || cartAction !== null || product.stock <= 0
                      }
                    >
                      {cartAction === "buy" ? "Adding..." : "Buy Now"}
                    </Button>
                  </div>
                </div>

                {/* Desktop fulfillment assurances */}
                <div className="mt-5 hidden grid-cols-2 gap-2.5 border-t border-border/60 pt-4 text-xs text-muted-foreground md:grid">
                  <div className="flex items-center gap-2 rounded-lg bg-forest-50/60 px-3 py-2">
                    <Truck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>Fast local delivery</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-forest-50/60 px-3 py-2">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>COD &amp; Online payment</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}