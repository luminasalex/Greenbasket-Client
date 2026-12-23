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
    const controller = new AbortController()

    async function fetchOffers() {
      try {
        const res = await fetch("/api/products", {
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
      <section className="py-6 sm:py-14">
        <div className="gb-container">
          <div className="flex gap-2.5 overflow-hidden sm:grid sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            <div className="h-56 w-[46vw] min-w-[152px] shrink-0 animate-pulse rounded-lg bg-forest-100/70 sm:h-72 sm:w-auto sm:min-w-0 sm:rounded-xl" />
            <div className="h-56 w-[46vw] min-w-[152px] shrink-0 animate-pulse rounded-lg bg-forest-100/70 sm:h-72 sm:w-auto sm:min-w-0 sm:rounded-xl" />
            <div className="hidden h-72 animate-pulse rounded-xl bg-forest-100/70 sm:block" />
          </div>
        </div>
      </section>
    )
  }

  if (offers.length === 0) {
    return null
  }

  return (
    <section className="py-6 sm:py-14">
      <div className="gb-container">
        <div className="mb-4 sm:mb-8">
          <h2 className="font-display text-lg font-semibold tracking-tight text-foreground sm:text-3xl">
            Special Offers
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:mt-1.5 sm:text-sm">
            Current savings on popular pantry and fresh picks.
          </p>
        </div>

        <div className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-3">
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
              className="group w-[46vw] min-w-[152px] shrink-0 snap-start overflow-hidden rounded-lg border border-border/80 bg-card shadow-card transition-all hover:border-forest-200 hover:shadow-card-hover sm:w-auto sm:min-w-0 sm:rounded-xl"
            >
              <div className="flex h-full flex-col">
                <Link
                  href={offer.href}
                  className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-forest-50/70 sm:aspect-[4/3]">
                    {offer.image ? (
                      <Image
                        src={offer.image}
                        alt={offer.title}
                        fill
                        unoptimized
                        sizes="(max-width: 639px) 46vw, (max-width: 1023px) 50vw, 33vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-forest-700/60 sm:gap-1.5">
                        <Tag className="h-6 w-6 sm:h-8 sm:w-8" aria-hidden="true" />
                        <span className="text-[10px] font-medium sm:text-xs">Special offer</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-2.5 sm:p-5">
                    <div className="mb-1 flex items-center justify-between gap-1 text-[10px] font-semibold tabular-nums sm:mb-2 sm:gap-2 sm:text-xs">
                      <span className="text-primary">-{offer.discount}% off</span>
                      <span className="truncate text-muted-foreground">
                        {offer.description}
                      </span>
                    </div>

                    <h3 className="line-clamp-2 text-[13px] font-semibold leading-tight text-foreground sm:text-base sm:leading-snug">
                      {offer.title}
                    </h3>

                    <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-1.5 tabular-nums sm:gap-2 sm:pt-3">
                      <span className="text-sm font-bold text-primary sm:text-lg">
                        {formatCurrency(offer.discountedPrice)}
                      </span>
                      <span className="text-[11px] text-muted-foreground line-through sm:text-sm">
                        {formatCurrency(offer.originalPrice)}
                      </span>
                    </div>
                  </div>
                </Link>
                <div className="border-t border-border/60 bg-background/40 p-2 sm:p-4">
                  <Link
                    href={offer.href}
                    className="inline-flex h-8 w-full items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground shadow-sm transition-all hover:bg-forest-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-10 sm:gap-1.5 sm:px-4 sm:text-sm"
                  >
                    Shop Now
                    <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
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