"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { motion, useReducedMotion } from "framer-motion"
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url"
import {
  parseHomepageProducts,
  type HomepageProduct,
} from "@/lib/homepage-products"
import { formatCurrency } from "@/lib/cart-checkout"

const API_URL = process.env.NEXT_PUBLIC_API_URL

interface Offer {
  id: string
  title: string
  description: string
  discount: number
  originalPrice: number
  discountedPrice: number
  href: string
  image?: ImageUrl
}

export function SpecialOffers() {
  const [offers, setOffers] = React.useState<Offer[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const reducedMotion = useReducedMotion()

  React.useEffect(() => {
    if (!API_URL) {
      console.error("NEXT_PUBLIC_API_URL is not set")
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsLoading(false)
      return
    }

    const controller = new AbortController()

    async function fetchOffers() {
      try {
        const res = await fetch(`${API_URL}/api/products`, {
          cache: "no-store",
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(`Offers fetch failed: ${res.status}`)

        const body: unknown = await res.json()
        const products = parseHomepageProducts(body)
        if (!products) {
          console.error(
            "Unexpected products response shape. Expected a products list in the API data.",
            body,
          )
          return
        }

        // Only show products with a real discount.
        const discounted: Offer[] = products
          .filter(
            (p): p is HomepageProduct & { comparePrice: number; discountPrice: number } =>
              p.comparePrice !== undefined &&
              p.discountPrice !== undefined &&
              p.discountPrice < p.comparePrice,
          )
          .slice(0, 3)
          .map((p) => {
            const savings = p.comparePrice - p.discountPrice
            return {
              id: p.id,
              title: p.name,
              description: `Save ${formatCurrency(savings)}`,
              discount: Math.max(1, Math.round((savings / p.comparePrice) * 100)),
              originalPrice: p.comparePrice,
              discountedPrice: p.discountPrice,
              href: `/product/${encodeURIComponent(p.slug)}`,
              image: p.images?.find(isHttpImageUrl),
            }
          })

        setOffers(discounted)
      } catch (err) {
        if (controller.signal.aborted) return
        console.error("Failed to fetch special offers:", err)
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    fetchOffers()
    return () => controller.abort()
  }, [])

  if (isLoading) {
    return (
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="h-64 rounded-2xl bg-gray-100" />
            <div className="h-64 rounded-2xl bg-gray-100" />
            <div className="h-64 rounded-2xl bg-gray-100" />
          </div>
        </div>
      </section>
    )
  }

  if (offers.length === 0) {
    return null
  }

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-green-600 mb-8">
          Special Offers
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {offers.map((offer, index) => (
            <motion.div
              key={offer.id}
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.4,
                delay: reducedMotion ? 0 : index * 0.08,
              }}
              whileHover={reducedMotion ? undefined : { y: -4 }}
              className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow"
            >
              <div className="flex h-full flex-col">
                <Link
                  href={offer.href}
                  className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600"
                >
                {offer.image ? (
                  <Image
                    src={offer.image}
                    alt={offer.title}
                    width={400}
                    height={200}
                    unoptimized
                    className="w-full h-48 object-cover"
                  />
                ) : (
                  <div className="h-48 bg-gray-100" />
                )}

                <div className="flex flex-1 flex-col p-4">
                  <h3 className="line-clamp-2 text-sm font-medium text-gray-900 mb-1">
                    {offer.title}
                  </h3>

                  <p className="text-xs text-gray-500 line-clamp-1 mb-2">
                    {offer.description}
                  </p>

                  <div className="mt-auto pt-3 flex items-baseline justify-between">
                    <span className="text-lg font-bold text-green-600">
                      -{offer.discount}% Off
                    </span>
                    <span className="text-xs text-gray-500">
                      {offer.description}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(offer.discountedPrice)}
                    </span>
                    <span className="text-sm text-gray-400 line-through">
                      {formatCurrency(offer.originalPrice)}
                    </span>
                  </div>
                </div>
                </Link>
                <div className="px-4 pb-4">
                  <Link
                    href={offer.href}
                    className="inline-flex min-h-10 items-center justify-center rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2"
                  >
                    Shop Now
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}