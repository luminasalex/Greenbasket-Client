"use client"

import * as React from "react"
import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
import { toast } from "@/components/ui/use-toast"

interface Product {
  _id: string
  name: string
  slug: string
  price: number
  comparePrice?: number
  discountPrice?: number
  stock: number
  images: string[]
  isFeatured: boolean
  unit: string
  description?: string
  category?: {
    name: string
  }
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [product, setProduct] = useState<Product | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user, isAuthenticated } = useAuth()

  useEffect(() => {
    if (!id) {
      setError("Product ID is required")
      setIsLoading(false)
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
  }, [id])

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

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="p-8 rounded-2xl bg-white shadow-xl">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
          <p className="text-gray-600">{error}</p>
          <Button onClick={() => window.history.back()} variant="outline">
            Go Back
          </Button>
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

  // Determine thumbnail border class for the first image
  const firstImageBorder = product.images && product.images.length > 0 ? "border-green-500" : ""

  // Build price display
  let priceElement
  if (product.discountPrice !== undefined) {
    priceElement = (
      <>
        <s className="text-lg text-gray-400 line-through">
          ${product.comparePrice?.toFixed(2) || ""}</s>
        
        <span className="text-3xl font-bold text-green-600">
          ${product.discountPrice.toFixed(2)}
        </span>
      </>
    )
  } else {
    priceElement = (
      <span className="text-3xl font-bold text-green-600">
        ${product.price.toFixed(2)}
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
              {product.images && product.images.length > 0 && product.images.map(function (img) {
                return (
                  <img
                    key={img}
                    src={img}
                    alt={product.name}
                    width={400}
                    height={300}
                    className="object-cover rounded-md hover:opacity-90 transition-opacity"
                  />
                )
              })}
              {product.images && product.images.length < 3 && (
                <div className="col-span-3 rounded-md bg-gray-100 flex items-center justify-center h-48 text-gray-400">
                  Add more images
                </div>
              )}
            </div>

            {/* Product Thumbnails */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              {product.images && product.images.map(function (img, idx) {
                const thumbBorderClass = idx === 0 && product.images.length > 0 ? "border-green-500" : ""
                return (
                  <img
                    key={idx}
                    src={img}
                    alt={product.name}
                    width={60}
                    height={60}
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
            {product.category && (
              <div className="mt-4 p-3 rounded bg-gray-100">
                <p className="text-sm text-gray-500">
                  Category: {product.category.name}
                </p>
              </div>
            )}

            {/* Add to Cart Button */}
            <div className="mt-8">
              <h3 className="text-sm font-medium text-gray-600 mb-3">Add to Cart</h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    value="1"
                    className="w-full py-2 px-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>

                <div>
                  <Button
                    variant="default"
                    size="lg"
                    onClick={() => {
                      if (!isAuthenticated) {
                        toast({
                          title: "Sign in required",
                          description: "Please sign in to add items to your cart.",
                          variant: "destructive",
                        })
                        return
                      }

                      // TODO: Integrate with existing cart API
                      toast({
                        title: "Coming Soon",
                        description:
                          "Add to cart functionality will be available after sign in.",

                      })
                    }}
                  >
                    Add to Cart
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