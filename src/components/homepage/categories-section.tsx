"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight, LayoutGrid } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url"

interface Category {
  id: string
  name: string
  slug: string
  image?: ImageUrl
  productCount: number
}

/**
 * Categories section: a responsive grid of category cards linking to shop pages.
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

  const heading = (
    <div className="mb-4 flex items-end justify-between gap-3 md:mb-6">
      <div>
        <p className="hidden text-[11px] font-semibold uppercase tracking-[0.16em] text-primary md:block">
          Departments
        </p>
        <h2 className="font-display text-lg font-semibold tracking-tight text-foreground md:mt-0.5 md:text-2xl">
          Shop by Category
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground md:mt-1 md:text-sm">
          Explore fresh produce, pantry staples, and everyday essentials.
        </p>
      </div>
      <Link
        href="/shop"
        className="shrink-0 whitespace-nowrap text-xs font-semibold text-primary transition-colors hover:text-forest-900 md:text-sm"
      >
        All categories →
      </Link>
    </div>
  )

  if (isLoading) {
    return (
      <section className="py-5 md:py-8">
        <div className="gb-container">
          {heading}
          <div className="flex gap-2.5 overflow-hidden sm:grid sm:grid-cols-3 sm:gap-3.5 md:grid-cols-4 lg:grid-cols-6 xl:gap-4">
            <Skeleton className="h-32 w-[38vw] min-w-[128px] shrink-0 rounded-lg sm:h-40 sm:w-auto sm:min-w-0 sm:rounded-xl" />
            <Skeleton className="h-32 w-[38vw] min-w-[128px] shrink-0 rounded-lg sm:h-40 sm:w-auto sm:min-w-0 sm:rounded-xl" />
            <Skeleton className="h-32 w-[38vw] min-w-[128px] shrink-0 rounded-lg sm:h-40 sm:w-auto sm:min-w-0 sm:rounded-xl" />
            <Skeleton className="hidden h-40 rounded-xl md:block" />
            <Skeleton className="hidden h-40 rounded-xl lg:block" />
            <Skeleton className="hidden h-40 rounded-xl lg:block" />
          </div>
        </div>
      </section>
    )
  }

  if (hasError) {
    return (
      <section className="py-5 md:py-8">
        <div className="gb-container">
          {heading}
          <div className="rounded-xl border border-border/80 bg-white px-4 py-8 text-center shadow-card sm:px-6 sm:py-10">
            <p className="mb-4 text-xs text-muted-foreground sm:mb-5 sm:text-sm">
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

  return (
    <section className="py-5 md:py-8">
      <div className="gb-container">
        {heading}

        <div className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:gap-3.5 sm:overflow-visible sm:pb-0 md:grid-cols-4 lg:grid-cols-6 xl:gap-4">
          {categories.map((category, index) => {
            const img = category.image

            return (
              <motion.div
                key={category.id}
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.35,
                  delay: reducedMotion ? 0 : index * 0.04,
                }}
                whileHover={reducedMotion ? undefined : { y: -3 }}
                className="group w-[36vw] min-w-[124px] shrink-0 snap-start overflow-hidden rounded-lg border border-border/80 bg-card shadow-card transition-all hover:border-forest-300/80 hover:shadow-card-hover sm:w-auto sm:min-w-0 sm:rounded-xl"
              >
                <Link
                  href={`/shop?fixedCategorySlug=${encodeURIComponent(category.slug)}`}
                  className="flex h-full flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-forest-50/70">
                    {img && isHttpImageUrl(img) ? (
                      <Image
                        src={img}
                        alt={category.name}
                        fill
                        unoptimized
                        sizes="(max-width: 639px) 36vw, (max-width: 1023px) 25vw, 17vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-forest-700/60">
                        <LayoutGrid className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 items-center justify-between gap-2 p-2.5 sm:p-3">
                    <h3 className="line-clamp-1 text-xs font-semibold leading-snug text-foreground md:text-[13px]">
                      {category.name}
                    </h3>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}