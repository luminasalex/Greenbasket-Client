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
          .slice(0, 5)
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
      <section id="special-offers" className="scroll-mt-28 py-5 md:py-7">
        <div className="gb-container">
          <div className="flex gap-2.5 overflow-hidden sm:grid sm:grid-cols-2 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            <div className="h-56 w-[46vw] min-w-[152px] shrink-0 animate-pulse rounded-xl bg-forest-100/70 sm:h-64 sm:w-auto sm:min-w-0" />
            <div className="h-56 w-[46vw] min-w-[152px] shrink-0 animate-pulse rounded-xl bg-forest-100/70 sm:h-64 sm:w-auto sm:min-w-0" />
            <div className="hidden h-64 animate-pulse rounded-xl bg-forest-100/70 md:block" />
            <div className="hidden h-64 animate-pulse rounded-xl bg-forest-100/70 lg:block" />
            <div className="hidden h-64 animate-pulse rounded-xl bg-forest-100/70 xl:block" />
          </div>
        </div>
      </section>
    )
  }

  if (offers.length === 0) {
    return null
  }

  return (
    <section
      id="special-offers"
      className="scroll-mt-28 py-5 md:border-y md:border-border/60 md:bg-gradient-to-br md:from-forest-50/75 md:via-white md:to-emerald-50/35 md:py-8"
    >
      <div className="gb-container">
        <div className="mb-3.5 flex items-center justify-between gap-3 md:mb-5">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-5 w-1 rounded-full bg-[#16803D] md:h-6"
            />
            <h2 className="font-display text-lg font-bold tracking-tight text-foreground md:text-[22px]">
              Special Offers
            </h2>
          </div>
          <Link
            href="/shop"
            className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#166534] transition-colors hover:text-forest-900 md:text-sm"
          >
            All deals →
          </Link>
        </div>

        <div className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 sm:gap-3.5 sm:overflow-visible sm:pb-0 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {offers.map((offer, index) => (
            <motion.div
              key={offer.id}
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.3,
                delay: reducedMotion ? 0 : index * 0.04,
              }}
              whileHover={reducedMotion ? undefined : { y: -2 }}
              className="group w-[46vw] min-w-[152px] shrink-0 snap-start overflow-hidden rounded-xl border border-border/80 bg-white shadow-card transition-all hover:border-forest-300/80 hover:shadow-card-hover sm:w-auto sm:min-w-0"
            >
              <div className="flex h-full flex-col">
                <Link
                  href={offer.href}
                  className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-white p-2">
                    {offer.image ? (
                      <div className="relative h-full w-full overflow-hidden rounded-lg bg-forest-50/40">
                        <Image
                          src={offer.image}
                          alt={offer.title}
                          fill
                          unoptimized
                          sizes="(max-width: 639px) 46vw, (max-width: 1023px) 33vw, (max-width: 1439px) 25vw, 20vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-lg bg-forest-50/60 text-forest-700/60">
                        <Tag className="h-6 w-6 sm:h-8 sm:w-8" aria-hidden="true" />
                        <span className="text-[10px] font-medium sm:text-xs">Special offer</span>
                      </div>
                    )}
                    <span className="absolute left-3 top-3 rounded-md bg-destructive px-2 py-0.5 text-[10px] font-bold text-white shadow-sm md:text-[11px]">
                      -{offer.discount}% OFF
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col px-2.5 pb-2 pt-1 md:px-3.5 md:pb-2.5">
                    <div className="mb-1 flex items-center justify-between gap-1 text-[10px] font-semibold tabular-nums md:text-[11px]">
                      <span className="rounded bg-forest-50 px-1.5 py-0.5 text-[#166534]">
                        {offer.description}
                      </span>
                    </div>

                    <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground md:min-h-[2.4rem] md:text-sm">
                      {offer.title}
                    </h3>

                    <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-2 tabular-nums">
                      <span className="text-base font-extrabold text-foreground md:text-[17px]">
                        {formatCurrency(offer.discountedPrice)}
                      </span>
                      <span className="text-[11px] text-muted-foreground line-through md:text-xs">
                        {formatCurrency(offer.originalPrice)}
                      </span>
                    </div>
                  </div>
                </Link>
                <div className="px-2.5 pb-2.5 pt-1 md:px-3.5 md:pb-3.5">
                  <Link
                    href={offer.href}
                    className="inline-flex h-8 w-full items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-[#166534] px-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#14532D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-9"
                  >
                    Shop Now
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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