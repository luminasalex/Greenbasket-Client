"use client";

import * as React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import { parseBanners, type Banner } from "@/lib/banners";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

const AUTO_SCROLL_MS = 5_000;

export function HeroSlider() {
  const reducedMotion = usePrefersReducedMotion();
  const [banners, setBanners] = React.useState<Banner[]>([]);
  const [perView, setPerView] = React.useState(1);
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    api
      .get<unknown>("/api/banners", { cache: "no-store" })
      .then(parseBanners)
      .then((items) => {
        if (!cancelled) setBanners(items.filter((banner) => banner.isActive));
      })
      .catch(() => {
        if (!cancelled) setBanners([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const update = () => setPerView(mediaQuery.matches ? 3 : 1);
    update();
    mediaQuery.addEventListener("change", update);
    return () => mediaQuery.removeEventListener("change", update);
  }, []);

  const total = banners.length;
  const visibleCount = Math.max(1, Math.min(perView, total));
  const maxIndex = Math.max(0, total - visibleCount);
  const safeIndex = Math.min(index, maxIndex);

  React.useEffect(() => {
    if (paused || reducedMotion || maxIndex === 0) return;
    const timer = setInterval(() => {
      setIndex((previous) => (previous >= maxIndex ? 0 : previous + 1));
    }, AUTO_SCROLL_MS);
    return () => clearInterval(timer);
  }, [paused, reducedMotion, maxIndex]);

  if (total === 0) return null;

  const goTo = (nextIndex: number) =>
    setIndex(Math.max(0, Math.min(nextIndex, maxIndex)));
  const next = () => goTo(safeIndex >= maxIndex ? 0 : safeIndex + 1);
  const previous = () => goTo(safeIndex <= 0 ? maxIndex : safeIndex - 1);

  return (
    <section
      className="md:border-b md:border-border/50 md:bg-gradient-to-b md:from-forest-50/75 md:via-forest-50/25 md:to-transparent"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Promotional banners"
    >
      <div className="gb-container pb-3 pt-2.5 md:pb-5 md:pt-5">
        <div className="relative">
          <div className="overflow-hidden rounded-xl md:rounded-2xl">
            <motion.div
              className="flex"
              style={{ width: `${(total / visibleCount) * 100}%` }}
              animate={{ x: `${-safeIndex * (100 / total)}%` }}
              transition={{
                duration: reducedMotion ? 0 : 0.6,
                ease: "easeInOut",
              }}
            >
              {banners.map((banner, bannerIndex) => (
                <div
                  key={banner.id}
                  className="shrink-0 px-0.5 sm:px-2"
                  style={{ width: `${100 / total}%` }}
                  aria-roledescription="slide"
                >
                  <a
                    href={banner.redirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={banner.altText}
                    className="group relative block aspect-[16/7.5] overflow-hidden rounded-lg border border-border/80 bg-forest-50 shadow-card transition-all duration-300 hover:border-forest-200 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:aspect-[16/6.5] md:rounded-xl"
                  >
                    <Image
                      src={banner.imageUrl}
                      alt={banner.altText}
                      fill
                      unoptimized
                      priority={bannerIndex < visibleCount}
                      sizes="(max-width: 767px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-12 bg-gradient-to-t from-black/15 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:block"
                    />
                  </a>
                </div>
              ))}
            </motion.div>
          </div>

          {maxIndex > 0 && (
            <>
              <button
                type="button"
                onClick={previous}
                aria-label="Previous banners"
                className="absolute left-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-white/95 text-foreground shadow-soft backdrop-blur-sm transition-all hover:scale-105 hover:bg-forest-50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:left-3 md:h-9 md:w-9"
              >
                <ChevronLeft className="h-4 w-4 md:h-5 md:w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next banners"
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-white/95 text-foreground shadow-soft backdrop-blur-sm transition-all hover:scale-105 hover:bg-forest-50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:right-3 md:h-9 md:w-9"
              >
                <ChevronRight className="h-4 w-4 md:h-5 md:w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {maxIndex > 0 && (
          <div className="mt-2.5 flex justify-center gap-1.5 md:mt-3.5 md:gap-2">
            {Array.from({ length: maxIndex + 1 }, (_, dotIndex) => (
              <button
                key={dotIndex}
                type="button"
                onClick={() => goTo(dotIndex)}
                aria-label={`Go to banner ${dotIndex + 1}`}
                aria-current={safeIndex === dotIndex}
                className={`h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:h-2 ${
                  safeIndex === dotIndex
                    ? "w-5 bg-primary md:w-7"
                    : "w-1.5 bg-forest-200 hover:bg-forest-400 md:w-2"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
