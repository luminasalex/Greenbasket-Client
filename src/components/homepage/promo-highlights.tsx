import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import promoDeliveryImg from "@/assets/images/promo_delivery_rider_1798040423914.jpg";
import promoGiftImg from "@/assets/images/promo_deal_gift_1798040425150.jpg";

export function PromoHighlights() {
  return (
    <section aria-label="Store highlights" className="py-2.5 md:py-4">
      <div className="gb-container">
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3 md:gap-4">
          {/* Card 1: Fast Doorstep Delivery */}
          <Link
            href="/shop"
            className="group relative flex min-h-[112px] items-center justify-between overflow-hidden rounded-xl bg-gradient-to-r from-[#2D8B22] to-[#1D6B1D] p-4 text-white shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover md:min-h-[132px] md:rounded-2xl md:p-5"
          >
            <div className="relative z-10 max-w-[58%] space-y-1">
              <h3 className="font-display text-base font-bold leading-tight md:text-lg">
                Fast Home Delivery
              </h3>
              <p className="text-[11px] font-medium text-emerald-50/90 md:text-xs">
                Fresh Local Doorstep Delivery
              </p>
              <span className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-white">
                <span>Shop Now</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </div>

            <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-xl md:h-28 md:w-36">
              <Image
                src={promoDeliveryImg}
                alt="GreenBasket local delivery courier"
                fill
                sizes="150px"
                className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 shadow-[inset_0_0_16px_6px_#1E6D1B]"
              />
            </div>
          </Link>

          {/* Card 2: Safe & Secure Shopping */}
          <Link
            href="/shop"
            className="group relative flex min-h-[112px] items-center gap-3.5 overflow-hidden rounded-xl border border-amber-200/70 bg-gradient-to-r from-[#FCF5E3] via-[#F9EDD0] to-[#F3DFAF] p-4 text-[#0E2617] shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover md:min-h-[132px] md:rounded-2xl md:p-5"
          >
            <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#16803D] text-white shadow-sm md:h-14 md:w-14">
              <ShieldCheck className="h-6 w-6 md:h-7 md:w-7" aria-hidden="true" />
            </div>

            <div className="relative z-10 min-w-0 flex-1 space-y-1">
              <h3 className="font-display text-base font-bold leading-tight text-[#0A2615] md:text-lg">
                Safe &amp; Secure Shopping Experience
              </h3>
              <span className="inline-flex items-center gap-1 pt-0.5 text-xs font-semibold text-[#14532D]">
                <span>Shop with Confidence</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </div>

            <ShieldCheck
              aria-hidden="true"
              className="pointer-events-none -right-2 h-24 w-24 shrink-0 text-amber-900/10"
            />
          </Link>

          {/* Card 3: Best Deals Everyday */}
          <Link
            href="/#special-offers"
            className="group relative flex min-h-[112px] items-center justify-between overflow-hidden rounded-xl bg-gradient-to-r from-[#062814] via-[#0B3B1E] to-[#134D2A] p-4 text-white shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover md:min-h-[132px] md:rounded-2xl md:p-5"
          >
            <div className="relative z-10 max-w-[56%] space-y-1">
              <h3 className="font-display text-base font-bold leading-tight md:text-lg">
                Best Deals Everyday
              </h3>
              <p className="text-[11px] font-medium text-emerald-100/85 md:text-xs">
                Verified Savings Across Essentials
              </p>
              <span className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[#67E25E]">
                <span>Don&apos;t Miss Out</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </div>

            <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-xl md:h-28 md:w-36">
              <Image
                src={promoGiftImg}
                alt="Special grocery gift deals"
                fill
                sizes="150px"
                className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 shadow-[inset_0_0_16px_6px_#082D17]"
              />
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
