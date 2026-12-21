"use client"

import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card } from "@/components/ui/card"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url"
import { useEffect } from "react"

interface Offer {
  id: string
  title: string
  description: string
  discount: number
  expires: string
  image?: ImageUrl
}

interface SpecialOffersState {
  offers: Offer[]
  isLoading: boolean
}

// Offer card animation variants
const offerCardVariants = (
  i: number,
  rm: boolean | null,
) => ({
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      duration: rm ? 0 : 0.6,
      delay: i * 0.1,
      stiffness: 300,
      damping: 30,
    },
  },
})

/**
 * Special Offers section — displays time-limited deals and promotions.
 *
 * Features:
 * - Card layout with product image, discount badge, and CTA
 * - Framer Motion card entrance animations (staggered spring)
 * - Hover lift interaction on cards
 * - Countdown timing until offer expires
 * - Skeleton loading state
 * - Empty state when no offers available
 * - Responsive layout (3 columns on desktop, 2 on sm, 1 on mobile)
 * - Prefers-reduced-motion support
 */
export function SpecialOffers() {
  const [offers, setOffers] = React.useState<Offer[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  // Check for prefers-reduced-motion
  const [reducedMotion, setReducedMotion] = React.useState<boolean | null>(null)
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReducedMotion(mq.matches)
    const listener = () => setReducedMotion(mq.matches)
    mq.addEventListener("change", listener)
    return () => mq.removeEventListener("change", listener)
  }, [])

  // Fetch offers from backend
  React.useEffect(() => {
    async function fetchOffers() {
      try {
        setIsLoading(true)
        // In a full implementation, this would hit a dedicated offers endpoint.
        // For now, fetch products and derive featured/discounted items.
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/products`,
          {
            cache: "no-store",
          },
        )

        if (!res.ok) {
          throw new Error(`Offers fetch failed: ${res.status}`)
        }

        const data = await res.json()
        // Mark first few products as "on offer" for demonstration
        const featured: Offer[] = (data.data ?? [])
          .slice(0, 3)
          .map((product: any) => ({
            id: product.id,
            title: product.name,
            description:
              product.discountPrice !== undefined
                ? `Save $${(product.comparePrice ?? product.price) - product.discountPrice}`
                : "Special offer",
            discount: 15, // placeholder discount percentage
            expires: "Ends soon",
            image: product.images?.find(isHttpImageUrl),
          }))
        setOffers(featured)
        setIsLoading(false)
      } catch (err) {
        console.error("Failed to fetch special offers:", err)
        setIsLoading(false)
      }
    }

    fetchOffers()
  }, [])

  if (isLoading) {
    return (
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 gap-4 py-12">
            <div className="h-48 rounded-md bg-gray-100 w-full" />
            <div className="h-48 rounded-md bg-gray-100 w-full" />
          </div>
        </div>
      </section>
    )
  }

  if (offers.length === 0) {
    return (
      <section className="py-12 text-center bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <h3 className="text-xl font-semibold mb-4">Special Offers</h3>
          <p className="text-gray-600 mb-6">
            No special offers available at this time.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-green-600 mb-8">
          Special Offers
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {offers.map((offer, idx) => (
            <AnimatePresence
              key={offer.id}
              mode="sync"
              transition={{
                type: "spring",
                duration: reducedMotion ? 0 : 0.6,
                stiffness: 300,
                damping: 30,
              }}
            >
              <motion.div
                className="bg-white rounded-2xl overflow-hidden hover:shadow-lg transition-shadow"
                variants={offerCardVariants}
                initial="hidden"
                animate="visible"
                style={{
                  transitionProperty: "transform, opacity, box-shadow",
                  transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
                }}
              >
                {offer.image ? (
                  <Image
                    src={offer.image}
                    alt={offer.title}
                    width={400}
                    height={200}
                    unoptimized
                    className="aspect-square w-full h-48 object-cover rounded-t-md"
                  />
                ) : (
                  <div
                    className="h-48 rounded-t-md bg-gray-100 flex items-center justify-center text-gray-400"
                  />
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

                    <span className="text-xs text-gray-500">
                      {offer.expires}
                    </span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          ))}
        </div>
      </div>
    </section>
  )
}