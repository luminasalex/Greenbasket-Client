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

const API_URL = process.env.NEXT_PUBLIC_API_URL

// Returns the price to charge, plus the original price if the item is on sale.
function getPrices(p: HomepageProduct): { current: number; original?: number } {
  if (
    p.discountPrice !== undefined &&
    p.comparePrice !== undefined &&
    p.discountPrice < p.comparePrice
  ) {
    return { current: p.discountPrice, original: p.comparePrice }
  }
  return { current: p.price }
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
    if (!API_URL) {
      console.error("NEXT_PUBLIC_API_URL is not set")
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHasError(true)
      setIsLoading(false)
      return
    }

    const controller = new AbortController()
    setIsLoading(true)
    setHasError(false)

    async function fetchProducts() {
      try {
        const res = await fetch(`${API_URL}/api/products`, {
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
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Featured Products
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Handpicked everyday essentials fresh from partner stores.
        </p>
      </div>
      <Link
        href="/shop"
        className="whitespace-nowrap shrink-0 text-sm font-semibold text-primary transition-colors hover:text-forest-900"
      >
        Browse all →
      </Link>
    </div>
  )

  if (isLoading) {
    return (
      <section className="py-12 sm:py-14">
        <div className="gb-container">
          {heading}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-80 rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
          </div>
        </div>
      </section>
    )
  }

  if (hasError) {
    return (
      <section className="py-12 sm:py-14">
        <div className="gb-container">
          {heading}
          <div className="rounded-xl border border-border/80 bg-white px-6 py-12 text-center shadow-card">
            <p className="mb-5 text-sm text-muted-foreground">
              Unable to load products at this time.
            </p>
            <Button onClick={() => setAttempt((n) => n + 1)} variant="outline">
              Retry
            </Button>
          </div>
        </div>
      </section>
    )
  }

  if (products.length === 0) {
    return (
      <section className="py-12 sm:py-14">
        <div className="gb-container">
          {heading}
          <div className="rounded-xl border border-border/80 bg-white px-6 py-12 text-center shadow-card">
            <p className="text-sm text-muted-foreground">
              No featured products available right now. Check back later!
            </p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-12 sm:py-14">
      <div className="gb-container">
        {heading}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product, index) => {
            const imageUrl = product.images?.find(isHttpImageUrl)
            const { current, original } = getPrices(product)
            const outOfStock = product.stock <= 0

            return (
              <motion.div
                key={product.id}
                initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.4,
                  delay: reducedMotion ? 0 : index * 0.06,
                }}
                whileHover={reducedMotion ? undefined : { y: -3 }}
                className="group flex flex-col overflow-hidden rounded-xl border border-border/80 bg-card shadow-card transition-all hover:border-forest-200 hover:shadow-card-hover"
              >
                <Link
                  href={`/product/${encodeURIComponent(product.slug)}`}
                  className="block flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-forest-50/70">
                    {imageUrl ? (
                      <Image
                        src={imageUrl}
                        alt={product.name}
                        fill
                        unoptimized
                        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-forest-700/60">
                        <ShoppingBasket className="h-8 w-8" aria-hidden="true" />
                        <span className="text-xs font-medium">No image</span>
                      </div>
                    )}
                  </div>

                  <div className="p-4 sm:p-5">
                    <h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
                      {product.name}
                    </h3>

                    {product.unit && (
                      <p className="mt-1 line-clamp-1 text-xs font-medium text-muted-foreground">
                        {product.unit}
                      </p>
                    )}

                    <div className="mt-3 flex items-baseline gap-2 tabular-nums">
                      <span className="text-lg font-bold text-primary">
                        {formatCurrency(current)}
                      </span>
                      {original !== undefined && (
                        <span className="text-sm text-muted-foreground line-through">
                          {formatCurrency(original)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>

                <div className="mt-auto border-t border-border/60 bg-background/40 p-4">
                  {outOfStock && (
                    <p className="mb-2.5 text-xs font-semibold text-destructive">
                      Out of stock
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-10 whitespace-nowrap"
                      onClick={() => handleCartAction(product, false)}
                      disabled={
                        authLoading ||
                        cartAction?.productId === product.id ||
                        outOfStock
                      }
                    >
                      {cartAction?.productId === product.id &&
                      cartAction.type === "add"
                        ? "Adding..."
                        : "Add to Cart"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="h-10 whitespace-nowrap"
                      onClick={() => handleCartAction(product, true)}
                      disabled={
                        authLoading ||
                        cartAction?.productId === product.id ||
                        outOfStock
                      }
                    >
                      {cartAction?.productId === product.id &&
                      cartAction.type === "buy"
                        ? "Adding..."
                        : "Buy Now"}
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