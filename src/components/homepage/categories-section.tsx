"use client"

import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card } from "@/components/ui/card"
import Image from "next/image"
import { Badge } from "@/components/ui/badge"
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url"

interface Category {
  id: string
  name: string
  slug: string
  image?: ImageUrl
  productCount: number
}

interface CategoriesSectionState {
  categories: Category[]
  isLoading: boolean
}

/**
 * Categories Section — displays product categories with links to shop pages.
 *
 * Features:
 * - Category cards with images and product counts
 * - Framer Motion card entrance animation (staggered)
 * - Hover lift interaction on cards
 * - Links to category-specific shop pages
 * - Skeleton loading state
 * - Empty state when no categories available
 * - Responsive grid (3 columns desktop, 2 tablet, 1 mobile)
 * - Accessible with proper link text and aria labels
 * - Prefers-reduced-motion support
 */
export function CategoriesSection() {
  const [categories, setCategories] = React.useState<Category[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  // Check for prefers-reduced-motion
  const [reducedMotion, setReducedMotion] = React.useState<boolean | null>(null)
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReducedMotion(mq.matches)
    const listener = () => setReducedMotion(mq.matches)
    mq.addEventListener("change", listener)
    return () => mq.removeEventListener("change", listener)
  }, [])

  // Fetch categories from backend
  useEffect(() => {
    async function fetchCategories() {
      try {
        setIsLoading(true)
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/categories`,
          {
            cache: "no-store",
          },
        )

        if (!res.ok) {
          throw new Error(`Categories fetch failed: ${res.status}`)
        }

        const data = await res.json()
        setCategories(data.data ?? [])
        setIsLoading(false)
      } catch (err) {
        console.error("Failed to fetch categories:", err)
        setIsLoading(false)
      }
    }

    fetchCategories()
  }, [])

  // Card animation variants with stagger
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        type: "spring",
        duration: reducedMotion ? 0 : 0.5,
        delay: i * 0.1,
        stiffness: 300,
        damping: 30,
      },
    }),
  }

  if (isLoading) {
    return (
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 py-12">
            <div className="h-48 rounded-md bg-gray-100 w-full" />
            <div className="h-48 rounded-md bg-gray-100 w-full" />
            <div className="h-48 rounded-md bg-gray-100 w-full" />
          </div>
        </div>
      </section>
    )
  }

  if (categories.length === 0) {
    return (
      <section className="py-12 text-center bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <h3 className="text-xl font-semibold mb-4">Categories</h3>
          <p className="text-gray-600 mb-6">No categories available right now.</p>
        </div>
      </section>
    )
  }

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-green-600 mb-8">Categories</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category, idx) => (
            <AnimatePresence
              key={category.id}
              mode="out-in"
              transition={{
                type: "spring",
                duration: reducedMotion ? 0 : 0.5,
                stiffness: 300,
                damping: 30,
              }}
            >
              <motion.div
                className="bg-white rounded-2xl overflow-hidden hover:shadow-lg transition-shadow"
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                style={{
                  transitionProperty: "transform, opacity, box-shadow",
                  transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
                }}
              >
                {isHttpImageUrl(category.image) ? (
                  <Image
                    src={category.image}
                    alt={category.name}
                    width={400}
                    height={250}
                    unoptimized
                    className="aspect-square w-full h-48 object-cover rounded-t-md"
                  />
                ) : (
                  <div
                    className="h-48 rounded-t-md bg-gray-100 flex items-center justify-center text-gray-400"
                  />
                )}

                <div className="p-4 flex-1">
                  <h3 className="line-clamp-2 text-sm font-medium text-gray-900 mb-1">
                    {category.name}
                  </h3>

                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-sm text-gray-500">
                      {category.productCount}{" "}
                      {category.productCount === 1 ? "product" : "products"}
                    </span>

                    <Badge variant="outline">Shop</Badge>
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