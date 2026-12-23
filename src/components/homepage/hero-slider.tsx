"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Leaf } from "lucide-react";
import heroBasketImg from "@/assets/images/hero_grocery_basket_1798040423343.jpg";
import { api } from "@/lib/api";
import { parseBanners, type Banner } from "@/lib/banners";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

const AUTO_SCROLL_MS = 6_000;

export function HeroSlider() {
  const reducedMotion = usePrefersReducedMotion();
  const [banners, setBanners] = React.useState<Banner[]>([]);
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

  const totalSlides = 1 + banners.length;
  const safeIndex = Math.min(index, totalSlides - 1);

  React.useEffect(() => {
    if (paused || reducedMotion || totalSlides <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1 >= totalSlides ? 0 : prev + 1));
    }, AUTO_SCROLL_MS);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, totalSlides]);

  const goTo = (nextIndex: number) =>
    setIndex(Math.max(0, Math.min(nextIndex, totalSlides - 1)));
  const next = () => goTo(safeIndex + 1 >= totalSlides ? 0 : safeIndex + 1);
  const previous = () => goTo(safeIndex <= 0 ? totalSlides - 1 : safeIndex - 1);

  return (
    <section
      className="pt-2.5 pb-2 md:pt-4 md:pb-3"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured promotions"
    >
      <div className="gb-container">
        <div className="relative overflow-hidden rounded-xl shadow-[0_12px_34px_-14px_rgba(11,59,30,0.35)] md:rounded-2xl">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{
              width: `${totalSlides * 100}%`,
              transform: `translateX(-${(safeIndex * 100) / totalSlides}%)`,
              transitionDuration: reducedMotion ? "0ms" : "500ms",
            }}
          >
            {/* Slide 0: Signature GreenBasket Hero Showcase */}
            <div
              className="relative shrink-0 overflow-hidden bg-[#0B3B1E]"
              style={{ width: `${100 / totalSlides}%` }}
              aria-roledescription="slide"
            >
              {/* Subtle ambient depth gradient */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_55%_45%,rgba(34,197,94,0.22),transparent_60%),linear-gradient(105deg,#072A15_0%,#0B3B1E_52%,#14532D_100%)]"
              />

              <div className="relative z-10 grid grid-cols-1 items-center gap-3 px-4 py-4 sm:px-6 sm:py-5 md:min-h-[260px] md:grid-cols-12 md:gap-4 md:px-8 md:py-5 lg:min-h-[290px] lg:px-10">
                {/* Left Column: Headline & Primary CTA */}
                <div className="md:col-span-5 lg:col-span-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-white/10 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-emerald-200 md:text-xs">
                    <Leaf className="h-3 w-3 text-[#6EE76B]" aria-hidden="true" />
                    Fresh &amp; Healthy
                  </span>

                  <h1 className="mt-2 font-display text-2xl font-bold leading-[1.08] tracking-tight text-white sm:text-3xl lg:text-[42px]">
                    Good Food
                    <span className="block text-[#67E25E]">Good Mood</span>
                  </h1>

                  <p className="mt-1.5 max-w-xs text-xs text-emerald-100/90 sm:text-sm md:mt-2.5">
                    Get fresh groceries delivered right to your door.
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2.5 md:mt-5">
                    <Link
                      href="/shop"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#5BE053] px-4 text-xs font-bold text-[#052E16] shadow-sm transition-all hover:bg-[#4AD242] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:h-10 md:px-5 md:text-sm"
                    >
                      <span>Shop Fresh</span>
                      <ArrowRight className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
                    </Link>

                    {/* Compact mobile deal pill */}
                    <Link
                      href="/#special-offers"
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-3 text-[11px] font-semibold text-white md:hidden"
                    >
                      Up to 50% OFF
                    </Link>
                  </div>
                </div>

                {/* Center Column: Produce Basket Showcase */}
                <div className="relative mx-auto flex w-full max-w-[240px] items-center justify-center sm:max-w-[290px] md:col-span-4 md:max-w-none lg:col-span-5">
                  <div className="relative aspect-[4/3] w-full max-w-[380px] overflow-hidden rounded-xl md:rounded-2xl">
                    <Image
                      src={heroBasketImg}
                      alt="Fresh produce wicker basket filled with greens, peppers, apples, oranges, and bananas"
                      fill
                      priority
                      sizes="(max-width: 767px) 280px, 380px"
                      className="object-cover object-center"
                    />
                    {/* Soft edge vignette to seamlessly merge background into #0B3B1E */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_28px_14px_#0B3B1E]"
                    />
                  </div>
                </div>

                {/* Right Column: Off-White Promo Card (md+) */}
                <div className="hidden md:flex md:col-span-3 justify-end">
                  <Link
                    href="/#special-offers"
                    className="group flex w-full max-w-[235px] flex-col justify-between rounded-2xl bg-[#F6F3E8] p-5 text-[#0F2417] shadow-lg transition-transform duration-300 hover:-translate-y-0.5"
                  >
                    <div>
                      <p className="text-xs font-semibold text-forest-800">
                        Up to
                      </p>
                      <p className="mt-0.5 font-display text-3xl font-extrabold tracking-tight text-[#082B16] lg:text-4xl">
                        50% OFF
                      </p>
                      <p className="mt-1 text-xs font-semibold text-foreground/85 lg:text-sm">
                        On Fresh Products
                      </p>
                    </div>

                    <div className="mt-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4A27] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors group-hover:bg-[#166534]">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>Limited Time</span>
                      </span>
                    </div>
                  </Link>
                </div>
              </div>
            </div>

            {/* Additional active admin banners from backend */}
            {banners.map((banner) => (
              <div
                key={banner.id}
                className="relative shrink-0 bg-forest-950"
                style={{ width: `${100 / totalSlides}%` }}
                aria-roledescription="slide"
              >
                <a
                  href={banner.redirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={banner.altText}
                  className="group relative block h-[220px] w-full overflow-hidden md:h-[290px]"
                >
                  <Image
                    src={banner.imageUrl}
                    alt={banner.altText}
                    fill
                    unoptimized
                    sizes="100vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </a>
              </div>
            ))}
          </div>

          {/* Carousel Controls when live backend banners are present */}
          {totalSlides > 1 && (
            <>
              <button
                type="button"
                onClick={previous}
                aria-label="Previous slide"
                className="absolute left-2.5 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-sm transition-all hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:h-9 md:w-9"
              >
                <ChevronLeft className="h-4 w-4 md:h-5 md:w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next slide"
                className="absolute right-2.5 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-sm transition-all hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:h-9 md:w-9"
              >
                <ChevronRight className="h-4 w-4 md:h-5 md:w-5" aria-hidden="true" />
              </button>
              <div className="absolute bottom-3 left-5 z-20 flex items-center gap-1.5">
                {Array.from({ length: totalSlides }, (_, dotIndex) => (
                  <button
                    key={dotIndex}
                    type="button"
                    onClick={() => goTo(dotIndex)}
                    aria-label={`Go to slide ${dotIndex + 1}`}
                    aria-current={safeIndex === dotIndex}
                    className={`h-1.5 rounded-full transition-all ${
                      safeIndex === dotIndex
                        ? "w-6 bg-white"
                        : "w-1.5 bg-white/45 hover:bg-white/75"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
