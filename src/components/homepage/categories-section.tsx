"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { motion, useReducedMotion } from "framer-motion"
import { LayoutGrid } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url"
import { getCategoryFallbackImage } from "@/lib/category-images"

interface Category {
  id: string
  name: string
  slug: string
  image?: ImageUrl
  productCount: number
}

/**
 * Categories section: compact warm-cream strip of clean white category tiles + "More" tile linking to /shop.
 */
export function CategoriesSection() {
  const reducedMotion = useReducedMotion()
  const [categories, setCategories] = React.useState<Category[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [hasError, setHasError] = React.useState(false)
  const [attempt, setAttempt] = React.useState(0)

  React.useEffect(() => {
    const controller = new AbortController()

    fetch("/api/categories", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Categories fetch failed: ${res.status}`)
        return res.json() as Promise<{ data?: Category[] }>
      })
      .then((body) => {
        setCategories(
          (body.data ?? []).map((category) => ({
            ...category,
            productCount: 0,
          })),
        )
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        console.error("Failed to fetch categories:", err)
        setHasError(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [attempt])

  if (isLoading) {
    return (
      <section className="py-2.5 md:py-3.5">
        <div className="gb-container">
          <div className="md:rounded-2xl md:border md:border-[#EFE8D6] md:bg-[#FAF6EC] md:p-3.5">
            <div className="flex gap-2.5 overflow-hidden sm:grid sm:grid-cols-5 sm:gap-2.5 md:grid-cols-5 lg:grid-cols-8 xl:grid-cols-10">
              {Array.from({ length: 10 }, (_, idx) => (
                <Skeleton
                  key={idx}
                  className="h-24 w-[26vw] min-w-[96px] shrink-0 rounded-xl sm:h-[108px] sm:w-auto sm:min-w-0"
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (hasError) {
    return (
      <section className="py-3 md:py-4">
        <div className="gb-container">
          <div className="rounded-xl border border-border/80 bg-white px-4 py-6 text-center shadow-card">
            <p className="mb-3 text-xs text-muted-foreground sm:text-sm">
              Unable to load categories right now.
            </p>
            <Button
              onClick={() => {
                setIsLoading(true)
                setHasError(false)
                setAttempt((n) => n + 1)
              }}
              variant="outline"
              size="sm"
            >
              Retry
            </Button>
          </div>
        </div>
      </section>
    )
  }

  if (categories.length === 0) {
    return null
  }

  const displayedCategories = categories.slice(0, 9)

  return (
    <section aria-label="Product categories" className="py-2.5 md:py-3.5">
      <div className="gb-container">
        <div className="mb-2.5 flex items-center justify-between md:hidden">
          <h2 className="font-display text-base font-semibold tracking-tight text-foreground">
            Categories
          </h2>
          <Link
            href="/shop"
            className="text-xs font-semibold text-primary hover:text-forest-900"
          >
            All →
          </Link>
        </div>

        <div className="md:rounded-2xl md:border md:border-[#EFE8D6] md:bg-[#FAF6EC] md:p-3.5">
          <div className="no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-5 sm:gap-2.5 sm:overflow-visible sm:pb-0 lg:grid-cols-8 xl:grid-cols-10">
            {displayedCategories.map((category, index) => {
              const remoteImg = category.image && isHttpImageUrl(category.image) ? category.image : undefined
              const fallbackImg = getCategoryFallbackImage(category.slug)

              return (
                <motion.div
                  key={category.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.25,
                    delay: reducedMotion ? 0 : index * 0.02,
                  }}
                  whileHover={reducedMotion ? undefined : { y: -2 }}
                  className="group w-[26vw] min-w-[94px] shrink-0 snap-start overflow-hidden rounded-xl border border-[#EFE8D6]/90 bg-white shadow-[0_1px_4px_rgba(15,52,29,0.04)] transition-all hover:border-forest-300 hover:shadow-card sm:w-auto sm:min-w-0"
                >
                  <Link
                    href={`/shop?fixedCategorySlug=${encodeURIComponent(category.slug)}`}
                    className="flex h-full flex-col items-center justify-between px-2 py-2.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:px-2.5 md:py-3"
                  >
                    <div className="relative mb-1.5 h-14 w-14 overflow-hidden rounded-lg bg-white md:h-16 md:w-16">
                      {remoteImg ? (
                        <Image
                          src={remoteImg}
                          alt={category.name}
                          fill
                          unoptimized
                          sizes="80px"
                          className="object-contain transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : fallbackImg ? (
                        <Image
                          src={fallbackImg}
                          alt={category.name}
                          fill
                          sizes="80px"
                          className="object-contain transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-forest-700/65">
                          <LayoutGrid className="h-5 w-5" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <h3 className="line-clamp-2 flex min-h-[2rem] items-center justify-center text-[11px] font-semibold leading-tight text-foreground md:text-xs">
                      {category.name}
                    </h3>
                  </Link>
                </motion.div>
              )
            })}

            {/* More tile linking to full /shop catalog */}
            <Link
              href="/shop"
              className="group flex w-[26vw] min-w-[94px] shrink-0 snap-start flex-col items-center justify-between rounded-xl border border-[#EFE8D6]/90 bg-white px-2 py-2.5 text-center shadow-[0_1px_4px_rgba(15,52,29,0.04)] transition-all hover:-translate-y-0.5 hover:border-forest-300 hover:shadow-card sm:w-auto sm:min-w-0 md:px-2.5 md:py-3"
            >
              <span className="mb-1.5 flex h-14 w-14 items-center justify-center md:h-16 md:w-16">
                <span className="grid grid-cols-2 gap-1 transition-transform duration-300 group-hover:scale-105">
                  <span className="h-3.5 w-3.5 rounded-[4px] bg-[#16803D]" />
                  <span className="h-3.5 w-3.5 rounded-[4px] bg-[#16803D]" />
                  <span className="h-3.5 w-3.5 rounded-[4px] bg-[#16803D]" />
                  <span className="h-3.5 w-3.5 rounded-[4px] bg-[#16803D]" />
                </span>
              </span>
              <span className="flex min-h-[2rem] items-center justify-center text-[11px] font-semibold text-foreground md:text-xs">
                More
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}