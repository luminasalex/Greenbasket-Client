"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { motion, useReducedMotion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/use-toast"
import { useAuth } from "@/hooks/useAuth"
import { api } from "@/lib/api"
import {
  getApiErrorMessage,
  type CartMutationResponse,
} from "@/lib/cart-checkout"
import { isHttpImageUrl } from "@/lib/image-url"
import {
  parseHomepageProducts,
  type HomepageProduct,
} from "@/lib/homepage-products"

const CURRENCY = "$" // Confirm the currency symbol for this store.
const API_URL = process.env.NEXT_PUBLIC_API_URL

function formatPrice(amount: number) {
  return `${CURRENCY}${amount.toFixed(2)}`
}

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
    <h2 className="text-3xl font-bold text-green-600 mb-8">Featured Products</h2>
  )

  if (isLoading) {
    return (
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          {heading}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <Skeleton className="h-72 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
        </div>
      </section>
    )
  }

  if (hasError) {
    return (
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 text-center">
          {heading}
          <p className="text-gray-600 mb-6">Unable to load products at this time.</p>
          <Button onClick={() => setAttempt((n) => n + 1)} variant="outline">
            Retry
          </Button>
        </div>
      </section>
    )
  }

  if (products.length === 0) {
    return (
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 text-center">
          {heading}
          <p className="text-gray-600">
            No featured products available right now. Check back later!
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4">
        {heading}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
                whileHover={reducedMotion ? undefined : { y: -4 }}
                className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-shadow overflow-hidden flex flex-col"
              >
                <Link
                  href={`/product/${encodeURIComponent(product.slug)}`}
                  className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green-600"
                >
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={product.name}
                      width={400}
                      height={250}
                      unoptimized
                      className="w-full h-48 object-cover"
                    />
                  ) : (
                    <div className="h-48 w-full bg-gray-200" />
                  )}

                  <div className="p-4">
                    <h3 className="line-clamp-2 text-sm font-medium text-gray-900 mb-1">
                      {product.name}
                    </h3>

                    {product.unit && (
                      <p className="text-sm text-gray-500 line-clamp-1">
                        {product.unit}
                      </p>
                    )}

                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-lg font-bold text-green-600">
                        {formatPrice(current)}
                      </span>
                      {original !== undefined && (
                        <span className="text-sm text-gray-400 line-through">
                          {formatPrice(original)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>

                <div className="mt-auto px-4 pb-4">
                  {outOfStock && (
                    <p className="mb-2 text-xs font-medium text-red-600">
                      Out of stock
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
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