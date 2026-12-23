"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { motion, useReducedMotion } from "framer-motion"
import { ShoppingBasket } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/use-toast"
import { useAuth } from "@/hooks/useAuth"
import { api } from "@/lib/api"
import {
  formatCurrency,
  getApiErrorMessage,
  type CartMutationResponse,
} from "@/lib/cart-checkout"
import { isHttpImageUrl } from "@/lib/image-url"
import {
  parseHomepageProducts,
  type HomepageProduct,
} from "@/lib/homepage-products"
import { getProductCardPrices } from "@/lib/product-pricing"

// Returns the price to charge, plus the original price if the item is on sale.
function getPrices(p: HomepageProduct): { current: number; original?: number } {
  const prices = getProductCardPrices(p)
  return { current: prices.current, original: prices.regular }
}

export function FeaturedProducts() {
  const router = useRouter()
  const reducedMotion = useReducedMotion()
  const { isAuthenticated, loading: authLoading } = useAuth()
  const [products, setProducts] = React.useState<HomepageProduct[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [hasError, setHasError] = React.useState(false)
  const [attempt, setAttempt] = React.useState(0)
  const [cartAction, setCartAction] = React.useState<{
    productId: string;
    type: "add" | "buy";
  } | null>(null)

  React.useEffect(() => {
    const controller = new AbortController()

    async function fetchProducts() {
      try {
        const res = await fetch("/api/products", {
          cache: "no-store",
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(`Products fetch failed: ${res.status}`)

        const body: unknown = await res.json()
        const list = parseHomepageProducts(body)
        if (!list) {
          throw new Error(
            "Unexpected products response shape. Expected a products list in the API data.",
          )
        }

        setProducts(list.filter((p) => p.isFeatured))
      } catch (err) {
        if (controller.signal.aborted) return
        console.error("Failed to fetch featured products:", err)
        setHasError(true)
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    fetchProducts()
    return () => controller.abort()
  }, [attempt])

  const handleCartAction = async (product: HomepageProduct, buyNow: boolean) => {
    if (!isAuthenticated) {
      const callbackUrl = `/product/${encodeURIComponent(product.slug)}`
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`)
      return
    }

    setCartAction({ productId: product.id, type: buyNow ? "buy" : "add" })
    try {
      await api.post<
        CartMutationResponse,
        { productId: string; quantity: number }
      >("/api/carts", { productId: product.id, quantity: 1 })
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

  const heading = (
    <div className="mb-4 flex items-end justify-between gap-3 md:mb-6 md:flex-wrap md:gap-4">
      <div className="min-w-0">
        <p className="hidden text-[11px] font-semibold uppercase tracking-[0.16em] text-primary md:block">
          Curated Picks
        </p>
        <h2 className="font-display text-lg font-semibold tracking-tight text-foreground md:mt-0.5 md:text-2xl">
          Featured Products
        </h2>
        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground md:mt-1 md:line-clamp-none md:text-sm">
          Handpicked everyday essentials fresh from partner stores.
        </p>
      </div>
      <Link
        href="/shop"
        className="shrink-0 whitespace-nowrap text-xs font-semibold text-primary transition-colors hover:text-forest-900 md:text-sm"
      >
        Browse all →
      </Link>
    </div>
  )

  if (isLoading) {
    return (
      <section className="py-6 md:py-10">
        <div className="gb-container">
          {heading}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            <Skeleton className="h-60 rounded-lg sm:h-72 sm:rounded-xl" />
            <Skeleton className="h-60 rounded-lg sm:h-72 sm:rounded-xl" />
            <Skeleton className="hidden h-72 rounded-xl md:block" />
            <Skeleton className="hidden h-72 rounded-xl lg:block" />
            <Skeleton className="hidden h-72 rounded-xl xl:block" />
            <Skeleton className="hidden h-72 rounded-xl 2xl:block" />
          </div>
        </div>
      </section>
    )
  }

  if (hasError) {
    return (
      <section className="py-6 md:py-10">
        <div className="gb-container">
          {heading}
          <div className="rounded-xl border border-border/80 bg-white px-4 py-8 text-center shadow-card sm:px-6 sm:py-12">
            <p className="mb-4 text-xs text-muted-foreground sm:mb-5 sm:text-sm">
              Unable to load products at this time.
            </p>
            <Button
              onClick={() => {
                setIsLoading(true)
                setHasError(false)
                setAttempt((n) => n + 1)
              }}
              variant="outline"
              size="sm"
            >
              Retry
            </Button>
          </div>
        </div>
      </section>
    )
  }

  if (products.length === 0) {
    return (
      <section className="py-6 md:py-10">
        <div className="gb-container">
          {heading}
          <div className="rounded-xl border border-border/80 bg-white px-4 py-8 text-center shadow-card sm:px-6 sm:py-12">
            <p className="text-xs text-muted-foreground sm:text-sm">
              No featured products available right now. Check back later!
            </p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-6 md:py-10">
      <div className="gb-container">
        {heading}

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {products.map((product, index) => {
            const imageUrl = product.images?.find(isHttpImageUrl)
            const { current, original } = getPrices(product)
            const discountPercent =
              original !== undefined && original > current
                ? Math.max(1, Math.round(((original - current) / original) * 100))
                : undefined
            const outOfStock = product.stock <= 0
            const lowStock = product.stock > 0 && product.stock <= 5

            return (
              <motion.div
                key={product.id}
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.35,
                  delay: reducedMotion ? 0 : index * 0.04,
                }}
                whileHover={reducedMotion ? undefined : { y: -3 }}
                className="group flex flex-col overflow-hidden rounded-lg border border-border/80 bg-card shadow-card transition-all hover:border-forest-300/80 hover:shadow-card-hover sm:rounded-xl"
              >
                <Link
                  href={`/product/${encodeURIComponent(product.slug)}`}
                  className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-forest-50/70 sm:aspect-[4/3]">
                    {imageUrl ? (
                      <Image
                        src={imageUrl}
                        alt={product.name}
                        fill
                        unoptimized
                        sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, (max-width: 1439px) 25vw, 18vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-forest-700/60 sm:gap-1.5">
                        <ShoppingBasket className="h-6 w-6 sm:h-8 sm:w-8" aria-hidden="true" />
                        <span className="text-[10px] font-medium sm:text-xs">No image</span>
                      </div>
                    )}

                    {discountPercent !== undefined && (
                      <span className="absolute left-2 top-2 rounded-md bg-destructive px-1.5 py-0.5 text-[10px] font-bold tracking-tight text-white shadow-sm md:px-2 md:text-[11px]">
                        -{discountPercent}%
                      </span>
                    )}

                    {lowStock && (
                      <span className="absolute right-2 top-2 hidden rounded-md bg-amber-500/95 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-sm md:inline-block">
                        Only {product.stock} left
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-2.5 md:p-3.5">
                    <h3 className="line-clamp-2 text-[13px] font-semibold leading-tight text-foreground md:min-h-[2.5rem] md:text-sm md:leading-snug">
                      {product.name}
                    </h3>

                    {product.unit && (
                      <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-muted-foreground md:mt-1 md:text-xs">
                        {product.unit}
                      </p>
                    )}

                    <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-1.5 tabular-nums md:gap-2 md:pt-2.5">
                      <span className="text-sm font-bold text-primary md:text-base">
                        {formatCurrency(current)}
                      </span>
                      {original !== undefined && (
                        <span className="text-[11px] text-muted-foreground line-through md:text-xs">
                          {formatCurrency(original)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>

                <div className="mt-auto border-t border-border/60 bg-background/40 p-2 md:p-3">
                  {outOfStock && (
                    <p className="mb-1.5 text-[10px] font-semibold text-destructive md:mb-2 md:text-xs">
                      Out of stock
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-1.5 md:gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 whitespace-nowrap px-1.5 text-[11px] md:h-9 md:px-2 md:text-[11px] xl:text-xs"
                      onClick={() => handleCartAction(product, false)}
                      disabled={
                        authLoading ||
                        cartAction?.productId === product.id ||
                        outOfStock
                      }
                    >
                      {cartAction?.productId === product.id &&
                      cartAction.type === "add" ? (
                        "Adding..."
                      ) : (
                        <>
                          <span className="sm:hidden">Add</span>
                          <span className="hidden sm:inline">Add to Cart</span>
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="h-8 whitespace-nowrap px-1.5 text-[11px] md:h-9 md:px-2 md:text-[11px] xl:text-xs"
                      onClick={() => handleCartAction(product, true)}
                      disabled={
                        authLoading ||
                        cartAction?.productId === product.id ||
                        outOfStock
                      }
                    >
                      {cartAction?.productId === product.id &&
                      cartAction.type === "buy" ? (
                        "Adding..."
                      ) : (
                        <>
                          <span className="sm:hidden">Buy</span>
                          <span className="hidden sm:inline">Buy Now</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}