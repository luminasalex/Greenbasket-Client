"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { motion, useReducedMotion } from "framer-motion"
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
        setCategories(body.data ?? [])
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
    <h2 className="text-3xl font-bold text-green-600 mb-8">Categories</h2>
  )

  if (isLoading) {
    return (
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          {heading}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        </div>
      </section>
    )
  }

  if (hasError) {
    return (
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 text-center">
          {heading}
          <p className="text-gray-600 mb-6">Unable to load categories right now.</p>
          <Button onClick={() => setAttempt((n) => n + 1)} variant="outline">
            Retry
          </Button>
        </div>
      </section>
    )
  }

  if (categories.length === 0) {
    return null
  }

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4">
        {heading}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
                whileHover={reducedMotion ? undefined : { y: -4 }}
                className="rounded-2xl bg-white shadow-sm hover:shadow-lg transition-shadow overflow-hidden"
              >
                <Link
                  href={`/shop/${category.slug}`}
                  className="flex h-full flex-col rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600"
                >
                  {img && isHttpImageUrl(img) ? (
                    <Image
                      src={img}
                      alt={category.name}
                      width={400}
                      height={250}
                      unoptimized
                      className="h-48 w-full object-cover"
                    />
                  ) : (
                    <div className="h-48 w-full bg-gray-100" />
                  )}

                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="line-clamp-2 text-sm font-medium text-gray-900 mb-2">
                      {category.name}
                    </h3>

                    <div className="mt-auto flex items-baseline justify-between">
                      <span className="text-sm text-gray-500">
                        {count} {count === 1 ? "product" : "products"}
                      </span>
                      <span className="text-sm font-medium text-green-600">Shop →</span>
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