"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight, Tag } from "lucide-react"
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
      <section className="py-12 sm:py-14">
        <div className="gb-container">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="h-72 animate-pulse rounded-xl bg-forest-100/70" />
            <div className="h-72 animate-pulse rounded-xl bg-forest-100/70" />
            <div className="h-72 animate-pulse rounded-xl bg-forest-100/70" />
          </div>
        </div>
      </section>
    )
  }

  if (offers.length === 0) {
    return null
  }

  return (
    <section className="py-12 sm:py-14">
      <div className="gb-container">
        <div className="mb-8">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Special Offers
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Current savings on popular pantry and fresh picks.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer, index) => (
            <motion.div
              key={offer.id}
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.4,
                delay: reducedMotion ? 0 : index * 0.08,
              }}
              whileHover={reducedMotion ? undefined : { y: -3 }}
              className="group overflow-hidden rounded-xl border border-border/80 bg-card shadow-card transition-all hover:border-forest-200 hover:shadow-card-hover"
            >
              <div className="flex h-full flex-col">
                <Link
                  href={offer.href}
                  className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-forest-50/70">
                    {offer.image ? (
                      <Image
                        src={offer.image}
                        alt={offer.title}
                        fill
                        unoptimized
                        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-forest-700/60">
                        <Tag className="h-8 w-8" aria-hidden="true" />
                        <span className="text-xs font-medium">Special offer</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold tabular-nums">
                      <span className="text-primary">-{offer.discount}% off</span>
                      <span className="text-muted-foreground">
                        {offer.description}
                      </span>
                    </div>

                    <h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
                      {offer.title}
                    </h3>

                    <div className="mt-auto flex items-baseline gap-2 pt-3 tabular-nums">
                      <span className="text-lg font-bold text-primary">
                        {formatCurrency(offer.discountedPrice)}
                      </span>
                      <span className="text-sm text-muted-foreground line-through">
                        {formatCurrency(offer.originalPrice)}
                      </span>
                    </div>
                  </div>
                </Link>
                <div className="border-t border-border/60 bg-background/40 p-4">
                  <Link
                    href={offer.href}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-forest-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    Shop Now
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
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