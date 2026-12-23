"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight, LayoutGrid } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url"

const API_URL = process.env.NEXT_PUBLIC_API_URL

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
    if (!API_URL) {
      console.error("NEXT_PUBLIC_API_URL is not set")
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHasError(true)
      setIsLoading(false)
      return
    }

    const controller = new AbortController()
    setIsLoading(true)
    setHasError(false)

    fetch(`${API_URL}/api/categories`, {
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
    <div className="mb-8">
      <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        Shop by Category
      </h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Explore fresh produce, pantry staples, and everyday essentials.
      </p>
    </div>
  )

  if (isLoading) {
    return (
      <section className="py-12 sm:py-16">
        <div className="gb-container">
          {heading}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      </section>
    )
  }

  if (hasError) {
    return (
      <section className="py-12 sm:py-16">
        <div className="gb-container">
          {heading}
          <div className="rounded-xl border border-border/80 bg-white px-6 py-12 text-center shadow-card">
            <p className="mb-5 text-sm text-muted-foreground">
              Unable to load categories right now.
            </p>
            <Button onClick={() => setAttempt((n) => n + 1)} variant="outline">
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
    <section className="py-12 sm:py-16">
      <div className="gb-container">
        {heading}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => {
            const img = category.image
            const count = category.productCount

            return (
              <motion.div
                key={category.id}
                initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.4,
                  delay: reducedMotion ? 0 : index * 0.06,
                }}
                whileHover={reducedMotion ? undefined : { y: -3 }}
                className="group overflow-hidden rounded-xl border border-border/80 bg-card shadow-card transition-all hover:border-forest-200 hover:shadow-card-hover"
              >
                <Link
                  href={`/shop?fixedCategorySlug=${encodeURIComponent(category.slug)}`}
                  className="flex h-full flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-forest-50/70">
                    {img && isHttpImageUrl(img) ? (
                      <Image
                        src={img}
                        alt={category.name}
                        fill
                        unoptimized
                        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-forest-700/60">
                        <LayoutGrid className="h-8 w-8" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
                      {category.name}
                    </h3>

                    <div className="mt-auto flex items-center justify-between pt-3 text-sm tabular-nums">
                      <span className="text-muted-foreground">
                        {count} {count === 1 ? "product" : "products"}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-primary transition-transform group-hover:translate-x-0.5">
                        Shop
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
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