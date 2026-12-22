"use client"

import * as React from "react"
import { motion, useReducedMotion } from "framer-motion"
import Image from "next/image"
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url"

const CURRENCY = "$" // Confirm the currency symbol for this store.

interface Product {
  id: string
  name: string
  price: number
  comparePrice?: number
  discountPrice?: number
  images?: string[]
}

interface Offer {
  id: string
  title: string
  description: string
  discount: number
  expires?: string
  image?: ImageUrl
}

export function SpecialOffers() {
  const [offers, setOffers] = React.useState<Offer[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const reducedMotion = useReducedMotion()

  React.useEffect(() => {
    const controller = new AbortController()

    async function fetchOffers() {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/products`,
          { signal: controller.signal },
        )
        if (!res.ok) {
          throw new Error(`Offers fetch failed: ${res.status}`)
        }

        const data: { data?: Product[] } = await res.json()

        // Only show products with a real discount.
        const discounted: Offer[] = (data.data ?? [])
          .filter(
            (p): p is Product & { comparePrice: number; discountPrice: number } =>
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
              description: `Save ${CURRENCY}${savings}`,
              discount: Math.round((savings / p.comparePrice) * 100),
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

              <div className="p-4">
                <h3 className="line-clamp-2 text-sm font-medium text-gray-900 mb-1">
                  {offer.title}
                </h3>

                <p className="text-xs text-gray-500 line-clamp-1 mb-2">
                  {offer.description}
                </p>

                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-lg font-bold text-green-600">
                    -{offer.discount}% Off
                  </span>

                  {offer.expires && (
                    <span className="text-xs text-gray-500">{offer.expires}</span>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}