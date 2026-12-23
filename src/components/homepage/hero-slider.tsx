"use client";

import * as React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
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
      className="relative mb-8 w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Promotional banners"
    >
      <div className="overflow-hidden rounded-2xl">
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
              className="shrink-0 px-2"
              style={{ width: `${100 / total}%` }}
              aria-roledescription="slide"
            >
              <a
                href={banner.redirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={banner.altText}
                className="relative block aspect-[16/7] overflow-hidden rounded-xl bg-slate-100"
              >
                <Image
                  src={banner.imageUrl}
                  alt={banner.altText}
                  fill
                  unoptimized
                  priority={bannerIndex < visibleCount}
                  sizes="(max-width: 767px) 100vw, 33vw"
                  className="object-cover"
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
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-xl shadow hover:bg-white"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next banners"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-xl shadow hover:bg-white"
          >
            ›
          </button>
          <div className="mt-3 flex justify-center gap-2">
            {Array.from({ length: maxIndex + 1 }, (_, dotIndex) => (
              <button
                key={dotIndex}
                type="button"
                onClick={() => goTo(dotIndex)}
                aria-label={`Go to banner ${dotIndex + 1}`}
                aria-current={safeIndex === dotIndex}
                className={`h-2.5 rounded-full transition-all ${
                  safeIndex === dotIndex ? "w-6 bg-green-600" : "w-2.5 bg-gray-300"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
