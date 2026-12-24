"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { useReducedMotion } from "framer-motion"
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

const AUTO_SCROLL_PX_PER_SEC = 34

/**
 * Categories section: warm-cream strip of clean white category tiles that smoothly
 * auto-scrolls rightward in an endless loop (pauses on hover/touch/focus),
 * paired with a pinned "More" tile linking to /shop.
 */
export function CategoriesSection() {
  const reducedMotion = useReducedMotion()
  const [categories, setCategories] = React.useState<Category[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [hasError, setHasError] = React.useState(false)
  const [attempt, setAttempt] = React.useState(0)
  const [isPaused, setIsPaused] = React.useState(false)

  const scrollerRef = React.useRef<HTMLDivElement | null>(null)
  const firstGroupRef = React.useRef<HTMLDivElement | null>(null)
  const secondGroupRef = React.useRef<HTMLDivElement | null>(null)
  const floatPosRef = React.useRef<number | null>(null)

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

  React.useEffect(() => {
    if (reducedMotion || categories.length === 0) return

    const scroller = scrollerRef.current
    const firstGroup = firstGroupRef.current
    const secondGroup = secondGroupRef.current
    if (!scroller || !firstGroup || !secondGroup) return

    const getLoopSpan = () => secondGroup.offsetLeft - firstGroup.offsetLeft

    if (floatPosRef.current === null) {
      const span = getLoopSpan()
      if (span > 0) {
        floatPosRef.current = span
        scroller.scrollLeft = span
      }
    }

    if (isPaused) {
      floatPosRef.current = scroller.scrollLeft
      return
    }

    let rafId = 0
    let lastTime = performance.now()

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      const loopSpan = getLoopSpan()
      if (loopSpan > 0) {
        let next = (floatPosRef.current ?? scroller.scrollLeft) - AUTO_SCROLL_PX_PER_SEC * dt
        if (next <= 0) {
          next += loopSpan
        } else if (next >= loopSpan * 2) {
          next -= loopSpan
        }
        floatPosRef.current = next
        scroller.scrollLeft = next
      }

      rafId = window.requestAnimationFrame(step)
    }

    rafId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(rafId)
  }, [categories.length, isPaused, reducedMotion])

  if (isLoading) {
    return (
      <section className="py-2.5 md:py-3.5">
        <div className="gb-container">
          <div className="md:rounded-2xl md:border md:border-[#EFE8D6] md:bg-[#FAF6EC] md:p-3.5">
            <div className="flex gap-2.5 overflow-hidden">
              {Array.from({ length: 10 }, (_, idx) => (
                <Skeleton
                  key={idx}
                  className="h-24 w-[104px] shrink-0 rounded-xl sm:h-[108px] md:w-[116px]"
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

  const renderCategoryTile = (category: Category, duplicate: boolean) => {
    const remoteImg =
      category.image && isHttpImageUrl(category.image) ? category.image : undefined
    const fallbackImg = getCategoryFallbackImage(category.slug)

    return (
      <div
        key={`${duplicate ? "dup-" : ""}${category.id}`}
        className="group w-[96px] shrink-0 overflow-hidden rounded-xl border border-[#EFE8D6]/90 bg-white shadow-[0_1px_4px_rgba(15,52,29,0.04)] transition-all hover:-translate-y-0.5 hover:border-forest-300 hover:shadow-card sm:w-[112px] md:w-[122px]"
      >
        <Link
          href={`/shop?fixedCategorySlug=${encodeURIComponent(category.slug)}`}
          tabIndex={duplicate ? -1 : undefined}
          className="flex h-full flex-col items-center justify-between px-2 py-2.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:px-2.5 md:py-3"
        >
          <div className="relative mb-1.5 h-14 w-14 overflow-hidden rounded-lg bg-white md:h-16 md:w-16">
            {remoteImg ? (
              <Image
                src={remoteImg}
                alt={duplicate ? "" : category.name}
                fill
                unoptimized
                sizes="80px"
                className="object-contain transition-transform duration-300 group-hover:scale-105"
              />
            ) : fallbackImg ? (
              <Image
                src={fallbackImg}
                alt={duplicate ? "" : category.name}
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
      </div>
    )
  }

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

        <div className="relative flex items-stretch gap-2 md:rounded-2xl md:border md:border-[#EFE8D6] md:bg-[#FAF6EC] md:p-3.5 md:gap-2.5">
          {/* Continuously auto-scrolling track */}
          <div className="relative min-w-0 flex-1 overflow-hidden">
            {/* Soft edge fade indicators on desktop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-5 bg-gradient-to-r from-[#FAF6EC] to-transparent md:block"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-5 bg-gradient-to-l from-[#FAF6EC] to-transparent md:block"
            />

            <div
              ref={scrollerRef}
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onPointerDown={() => setIsPaused(true)}
              onPointerUp={() => setIsPaused(false)}
              onPointerCancel={() => setIsPaused(false)}
              onFocusCapture={() => setIsPaused(true)}
              onBlurCapture={() => setIsPaused(false)}
              className="no-scrollbar flex overflow-x-auto py-0.5"
            >
              <div ref={firstGroupRef} className="flex shrink-0 gap-2 md:gap-2.5 pr-2 md:pr-2.5">
                {categories.map((category) => renderCategoryTile(category, false))}
              </div>
              <div
                ref={secondGroupRef}
                aria-hidden="true"
                className="flex shrink-0 gap-2 md:gap-2.5 pr-2 md:pr-2.5"
              >
                {categories.map((category) => renderCategoryTile(category, true))}
              </div>
            </div>
          </div>

          {/* Pinned "More" tile linking to full /shop catalog */}
          <Link
            href="/shop"
            className="group hidden md:flex w-[116px] shrink-0 flex-col items-center justify-between rounded-xl border border-[#EFE8D6]/90 bg-white px-2.5 py-3 text-center shadow-[0_1px_4px_rgba(15,52,29,0.04)] transition-all hover:-translate-y-0.5 hover:border-forest-300 hover:shadow-card"
          >
            <span className="mb-1.5 flex h-16 w-16 items-center justify-center">
              <span className="grid grid-cols-2 gap-1 transition-transform duration-300 group-hover:scale-105">
                <span className="h-3.5 w-3.5 rounded-[4px] bg-[#16803D]" />
                <span className="h-3.5 w-3.5 rounded-[4px] bg-[#16803D]" />
                <span className="h-3.5 w-3.5 rounded-[4px] bg-[#16803D]" />
                <span className="h-3.5 w-3.5 rounded-[4px] bg-[#16803D]" />
              </span>
            </span>
            <span className="flex min-h-[2rem] items-center justify-center text-xs font-semibold text-foreground">
              More
            </span>
          </Link>
        </div>
      </div>
    </section>
  )
}