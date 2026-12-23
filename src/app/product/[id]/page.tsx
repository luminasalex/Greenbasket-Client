"use client"

import * as React from "react"
import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Image from "next/image"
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
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/products/${id}`, {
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p role="status">
          {authLoading ? "Checking your session..." : "Redirecting to sign in..."}
        </p>
      </div>
    )
  }

  if (!id || error) {
    const errorMessage = error ?? "Product ID is required"

    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="p-8 rounded-2xl bg-white shadow-xl">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
          <p className="text-gray-600">{errorMessage}</p>
          <Button onClick={() => window.history.back()} variant="outline">
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="p-8 rounded-2xl bg-white shadow-xl">
          <div className="animate-pulse rounded-xl w-64 h-48 bg-gray-100 mb-6"></div>
          <p className="text-gray-600">Loading product details...</p>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="p-8 rounded-2xl bg-white shadow-xl">
          <h2 className="text-2xl font-bold text-gray-600">Product Not Found</h2>
          <p className="text-gray-600">
            The product you&apos;re looking for does not exist or is unavailable.
          </p>
          <Button onClick={() => window.history.back()} variant="outline">
            Go Back
          </Button>
        </div>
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

  // Build price display
  let priceElement
  if (product.discountPrice !== undefined) {
    priceElement = (
      <>
        <s className="text-lg text-gray-400 line-through">
          {product.comparePrice !== undefined
            ? formatCurrency(product.comparePrice)
            : ""}
        </s>
        <span className="text-3xl font-bold text-green-600">
          {formatCurrency(product.discountPrice)}
        </span>
      </>
    )
  } else {
    priceElement = (
      <span className="text-3xl font-bold text-green-600">
        {formatCurrency(product.price)}
      </span>
    )
  }

  return (
    <section className="py-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Product Image Gallery */}
          <div>
            <h2 className="text-xl font-medium text-gray-600 mb-4">Product Images</h2>
            <div className="grid grid-cols-3 gap-2">
              {imageUrls.length > 0 ? imageUrls.map(function (img) {
                return (
                  <Image
                    key={img}
                    src={img}
                    alt={product.name}
                    width={400}
                    height={300}
                    unoptimized
                    className="object-cover rounded-md hover:opacity-90 transition-opacity"
                  />
                )
              }) : (
                <div className="col-span-3 rounded-md bg-gray-100 flex items-center justify-center h-48 text-gray-400">
                  No image URLs available
                </div>
              )}
            </div>

            {/* Product Thumbnails */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              {imageUrls.map(function (img, idx) {
                const thumbBorderClass = idx === 0 ? "border-green-500" : ""
                return (
                  <Image
                    key={idx}
                    src={img}
                    alt={product.name}
                    width={60}
                    height={60}
                    unoptimized
                    className={"object-cover rounded-sm hover:opacity-70 cursor-pointer border-2 " + thumbBorderClass}
                  />
                )
              })}
            </div>
          </div>

          {/* Product Details */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {product.name}
            </h1>

            <p className="text-gray-500 mb-2">
              {product.slug || ""}
            </p>

            {/* Price */}
            <div className="mt-4 flex items-baseline gap-2">
              {priceElement}
            </div>

            {/* Stock Status */}
            <div className={product.stock > 0 ? "bg-green-100 text-green-800 mt-4 p-3 rounded" : "bg-red-100 text-red-800 mt-4 p-3 rounded"}>
              {product.stock > 0 ? product.stock + " " + product.unit + " in stock" : "Out of stock"}
            </div>

            {/* Description */}
            {product.description && (
              <div className="mt-6 space-y-4">
                <h3 className="text-lg font-medium text-gray-600 mb-2">Description</h3>
                <p className="text-gray-500 line-clamp-4">
                  {product.description}
                </p>
              </div>
            )}

            {/* Category */}
            {product.categoryId && (
              <div className="mt-4 p-3 rounded bg-gray-100">
                <p className="text-sm text-gray-500">
                  Category: {categoryName ?? "Category information unavailable"}
                </p>
              </div>
            )}
            <div className="mt-4 rounded bg-gray-100 p-3">
              <p className="text-sm text-gray-500">
                Store: {storeName ?? "Store information unavailable"}
              </p>
            </div>

            {/* Cart actions */}
            <div className="mt-8">
              <h3 className="text-sm font-medium text-gray-600 mb-3">Choose quantity</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={product.stock}
                    step="1"
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    className="w-full py-2 px-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant="default"
                    onClick={() => handleCartAction(false)}
                    disabled={
                      authLoading || cartAction !== null || product.stock <= 0
                    }
                  >
                    {cartAction === "add" ? "Adding..." : "Add to Cart"}
                  </Button>
                  <Button
                    variant="outline"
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
    </section>
  )
}