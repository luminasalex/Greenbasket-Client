"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBasket } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  parseHomepageProducts,
  type HomepageProduct,
} from "@/lib/homepage-products";
import { formatCurrency } from "@/lib/cart-checkout";
import { isHttpImageUrl } from "@/lib/image-url";
import { getProductCardPrices } from "@/lib/product-pricing";

const SHOP_SECTION_PRODUCT_LIMIT = 10;

export function ShopSection() {
  const [products, setProducts] = React.useState<HomepageProduct[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    const controller = new AbortController();
    async function loadProducts() {
      try {
        const response = await fetch(
          `/api/products?limit=${SHOP_SECTION_PRODUCT_LIMIT}&sortBy=newest`,
          { cache: "no-store", signal: controller.signal },
        );
        if (!response.ok) throw new Error("Unable to load shop products");
        const parsed = parseHomepageProducts(await response.json());
        if (parsed) {
          const nonFeatured = parsed.filter((product) => !product.isFeatured);
          const catalog = nonFeatured.length > 0 ? nonFeatured : parsed;
          setProducts(catalog.slice(0, SHOP_SECTION_PRODUCT_LIMIT));
        }
      } catch (error) {
        if (!controller.signal.aborted) console.error(error);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }
    void loadProducts();
    return () => controller.abort();
  }, []);

  return (
    <section className="py-5 md:py-8">
      <div className="gb-container">
        <div className="mb-3.5 flex items-center justify-between gap-3 md:mb-5">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-5 w-1 rounded-full bg-[#16803D] md:h-6"
            />
            <h2 className="font-display text-lg font-bold tracking-tight text-foreground md:text-[22px]">
              Explore Groceries
            </h2>
          </div>
          <Link
            href="/shop"
            className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#166534] transition-colors hover:text-forest-900 md:text-sm"
          >
            View All Products →
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: SHOP_SECTION_PRODUCT_LIMIT }, (_, index) => (
              <Skeleton key={index} className="h-56 rounded-xl sm:h-64" />
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {products.map((product) => {
              const imageUrl = product.images?.find(isHttpImageUrl);
              const prices = getProductCardPrices(product);
              const discountPercent =
                prices.regular !== undefined && prices.regular > prices.current
                  ? Math.max(
                      1,
                      Math.round(((prices.regular - prices.current) / prices.regular) * 100),
                    )
                  : undefined;

              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border/80 bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-forest-300/80 hover:shadow-card-hover"
                >
                  <Link
                    href={`/product/${encodeURIComponent(product.slug)}`}
                    className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-white p-2">
                      {imageUrl ? (
                        <div className="relative h-full w-full overflow-hidden rounded-lg bg-forest-50/40">
                          <Image
                            src={imageUrl}
                            alt={product.name}
                            fill
                            unoptimized
                            sizes="(max-width:639px) 50vw, (max-width:1023px) 33vw, (max-width:1439px) 25vw, 20vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                      ) : (
                        <div className="flex h-full items-center justify-center rounded-lg bg-forest-50/60 text-forest-700/60">
                          <ShoppingBasket className="h-6 w-6 sm:h-8 sm:w-8" />
                        </div>
                      )}
                      {discountPercent !== undefined && (
                        <span className="absolute left-3 top-3 rounded-md bg-destructive px-2 py-0.5 text-[10px] font-bold text-white shadow-sm md:text-[11px]">
                          -{discountPercent}%
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col px-2.5 pb-3 pt-1 md:px-3.5 md:pb-3.5">
                      <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground md:min-h-[2.4rem] md:text-sm">
                        {product.name}
                      </h3>
                      {product.unit && (
                        <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-muted-foreground md:text-xs">
                          ({product.unit})
                        </p>
                      )}
                      <div className="mt-auto flex flex-wrap items-baseline justify-between gap-1.5 pt-2 tabular-nums">
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <span className="text-base font-extrabold text-foreground md:text-[17px]">
                            {formatCurrency(prices.current)}
                          </span>
                          {prices.regular !== undefined && (
                            <span className="text-[11px] text-muted-foreground line-through md:text-xs">
                              {formatCurrency(prices.regular)}
                            </span>
                          )}
                        </div>
                        <span className="hidden text-[11px] font-semibold text-[#166534] group-hover:underline md:inline-block">
                          View →
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-border/80 bg-white p-6 text-center text-xs text-muted-foreground sm:p-8 sm:text-sm">
            No shop products are available right now.
          </p>
        )}
      </div>
    </section>
  );
}
