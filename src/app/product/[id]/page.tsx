"use client"

import * as React from "react"
import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, CheckCircle2, ShoppingBasket, Store, Tag, XCircle } from "lucide-react"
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
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/products/${id}`, {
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
        <main className="gb-container flex-1 py-10">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="aspect-[4/3] animate-pulse rounded-2xl bg-forest-100/70" />
            <div className="space-y-4 rounded-2xl border border-border/80 bg-white p-8 shadow-card">
              <div className="h-8 w-2/3 animate-pulse rounded-lg bg-forest-100/70" />
              <div className="h-5 w-1/3 animate-pulse rounded-lg bg-forest-100/70" />
              <div className="h-24 w-full animate-pulse rounded-lg bg-forest-100/70" />
              <p className="text-sm text-muted-foreground">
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
  const primaryImageUrl = imageUrls[0]

  // Build price display
  let priceElement
  if (product.discountPrice !== undefined) {
    priceElement = (
      <>
        <span className="font-display text-3xl font-semibold text-primary tabular-nums">
          {formatCurrency(product.discountPrice)}
        </span>
        {product.comparePrice !== undefined && (
          <s className="text-lg text-muted-foreground line-through tabular-nums">
            {formatCurrency(product.comparePrice)}
          </s>
        )}
      </>
    )
  } else {
    priceElement = (
      <span className="font-display text-3xl font-semibold text-primary tabular-nums">
        {formatCurrency(product.price)}
      </span>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1 py-8 sm:py-12">
        <div className="gb-container">
          <Link
            href="/shop"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Shop
          </Link>

          <div className="grid items-start gap-8 lg:grid-cols-12">
            {/* Product Image Gallery */}
            <div className="space-y-3 lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-border/80 bg-white p-3 shadow-card sm:p-4">
                {primaryImageUrl ? (
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-forest-50/70">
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
                  <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-xl bg-forest-50/70 text-forest-700/60">
                    <ShoppingBasket className="h-10 w-10" aria-hidden="true" />
                    <span className="text-sm font-medium">
                      No image URLs available
                    </span>
                  </div>
                )}

                {imageUrls.length > 1 && (
                  <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
                    {imageUrls.map(function (img, idx) {
                      const thumbBorderClass =
                        idx === 0
                          ? "border-primary ring-1 ring-primary/20"
                          : "border-border hover:border-forest-300"
                      return (
                        <div
                          key={`${img}-${idx}`}
                          className={
                            "relative aspect-square overflow-hidden rounded-lg border bg-forest-50/50 transition-all " +
                            thumbBorderClass
                          }
                        >
                          <Image
                            src={img}
                            alt={product.name}
                            fill
                            unoptimized
                            sizes="(max-width: 639px) 30vw, 15vw"
                            className="object-cover"
                          />
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Product Details */}
            <div className="rounded-2xl border border-border/80 bg-white p-6 shadow-card sm:p-8 lg:col-span-5">
              <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {product.name}
              </h1>

              {product.unit && (
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {product.unit}
                </p>
              )}

              {/* Price */}
              <div className="mt-5 flex items-baseline gap-3">
                {priceElement}
              </div>

              {/* Stock Status */}
              <div
                className={
                  product.stock > 0
                    ? "mt-5 inline-flex items-center gap-2 rounded-lg border border-forest-200 bg-forest-50 px-3 py-2 text-sm font-medium text-forest-800 tabular-nums"
                    : "mt-5 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
                }
              >
                {product.stock > 0 ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {product.stock > 0
                    ? product.stock + " " + product.unit + " in stock"
                    : "Out of stock"}
                </span>
              </div>

              {/* Description */}
              {product.description && (
                <div className="mt-6 border-t border-border/70 pt-5">
                  <h2 className="text-sm font-semibold text-foreground">
                    Description
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {product.description}
                  </p>
                </div>
              )}

              {/* Metadata */}
              <div className="mt-6 space-y-2.5 border-t border-border/70 pt-5 text-sm">
                {product.categoryId && (
                  <div className="flex items-center gap-2.5 text-muted-foreground">
                    <Tag className="h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                    <span>
                      Category:{" "}
                      <span className="font-medium text-foreground">
                        {categoryName ?? "Category information unavailable"}
                      </span>
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2.5 text-muted-foreground">
                  <Store className="h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                  <span>
                    Store:{" "}
                    <span className="font-medium text-foreground">
                      {storeName ?? "Store information unavailable"}
                    </span>
                  </span>
                </div>
              </div>

              {/* Cart actions */}
              <div className="mt-7 border-t border-border/70 pt-6">
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="product-quantity"
                      className="mb-1.5 block text-sm font-medium text-foreground"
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
                      className="gb-field max-w-[10rem] tabular-nums"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <Button
                      variant="default"
                      size="lg"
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
                      onClick={() => handleCartAction(true)}
                      disabled={
                        authLoading || cartAction !== null || product.stock <= 0
                      }
                    >
                      {cartAction === "buy" ? "Adding..." : "Buy Now"}
                    </Button>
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