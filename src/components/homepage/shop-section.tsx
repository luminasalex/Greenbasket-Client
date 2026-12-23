"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBasket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  parseHomepageProducts,
  type HomepageProduct,
} from "@/lib/homepage-products";
import { formatCurrency } from "@/lib/cart-checkout";
import { isHttpImageUrl } from "@/lib/image-url";
import { getProductCardPrices } from "@/lib/product-pricing";

const SHOP_SECTION_PRODUCT_LIMIT = 12;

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
    <section className="border-t border-border/70 py-6 md:py-10">
      <div className="gb-container">
        <div className="mb-4 flex items-end justify-between gap-3 md:mb-6 md:flex-wrap md:gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary md:text-[11px]">
              Shop
            </p>
            <h2 className="mt-0.5 font-display text-lg font-semibold tracking-tight text-foreground md:mt-0.5 md:text-2xl">
              Explore Groceries
            </h2>
            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground md:mt-1 md:line-clamp-none md:text-sm">
              Featured products are shown above; this section includes the rest of the catalog.
            </p>
          </div>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-8 shrink-0 whitespace-nowrap px-2.5 text-xs md:h-9 md:px-4 md:text-sm"
          >
            <Link href="/shop">
              <span className="sm:hidden">View all</span>
              <span className="hidden sm:inline">View all products</span>
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {Array.from({ length: SHOP_SECTION_PRODUCT_LIMIT }, (_, index) => (
              <Skeleton key={index} className="h-52 rounded-lg sm:h-64 sm:rounded-xl" />
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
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
                  className="group flex flex-col overflow-hidden rounded-lg border border-border/80 bg-card shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-forest-300/80 hover:shadow-card-hover sm:rounded-xl"
                >
                  <Link
                    href={`/product/${encodeURIComponent(product.slug)}`}
                    className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <div className="relative aspect-square overflow-hidden bg-forest-50/70 sm:aspect-[4/3]">
                      {imageUrl ? (
                        <Image
                          src={imageUrl}
                          alt={product.name}
                          fill
                          unoptimized
                          sizes="(max-width:639px) 50vw, (max-width:1023px) 33vw, (max-width:1439px) 25vw, 18vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-forest-700/60">
                          <ShoppingBasket className="h-6 w-6 sm:h-8 sm:w-8" />
                        </div>
                      )}
                      {discountPercent !== undefined && (
                        <span className="absolute left-2 top-2 rounded-md bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm md:px-2 md:text-[11px]">
                          -{discountPercent}%
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-2.5 md:p-3.5">
                      <h3 className="line-clamp-2 text-[13px] font-semibold leading-tight text-foreground md:min-h-[2.5rem] md:text-sm md:leading-snug">
                        {product.name}
                      </h3>
                      {product.unit && (
                        <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-muted-foreground md:mt-1 md:text-xs">
                          {product.unit}
                        </p>
                      )}
                      <div className="mt-auto flex flex-wrap items-baseline justify-between gap-1.5 pt-1.5 tabular-nums md:pt-2.5">
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <span className="text-sm font-bold text-primary md:text-base">
                            {formatCurrency(prices.current)}
                          </span>
                          {prices.regular !== undefined && (
                            <span className="text-[11px] text-muted-foreground line-through md:text-xs">
                              {formatCurrency(prices.regular)}
                            </span>
                          )}
                        </div>
                        <span className="hidden text-[11px] font-medium text-primary/80 group-hover:text-primary md:inline-block">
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
