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

const SHOP_SECTION_PRODUCT_LIMIT = 6;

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
    <section className="border-t border-border/70 py-6 sm:py-14">
      <div className="gb-container">
        <div className="mb-4 flex items-end justify-between gap-3 sm:mb-8 sm:flex-wrap sm:gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary sm:text-xs sm:tracking-[0.18em]">
              Shop
            </p>
            <h2 className="mt-0.5 font-display text-lg font-semibold tracking-tight text-foreground sm:mt-1 sm:text-3xl">
              Explore Groceries
            </h2>
            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground sm:mt-1.5 sm:line-clamp-none sm:text-sm">
              Featured products are shown above; this section includes the rest of the catalog.
            </p>
          </div>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-8 shrink-0 whitespace-nowrap px-2.5 text-xs sm:h-10 sm:px-4 sm:text-sm"
          >
            <Link href="/shop">
              <span className="sm:hidden">View all</span>
              <span className="hidden sm:inline">View all products</span>
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {Array.from({ length: SHOP_SECTION_PRODUCT_LIMIT }, (_, index) => (
              <Skeleton key={index} className="h-52 rounded-lg sm:h-80 sm:rounded-xl" />
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {products.map((product) => {
              const imageUrl = product.images?.find(isHttpImageUrl);
              const prices = getProductCardPrices(product);
              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-lg border border-border/80 bg-card shadow-card sm:rounded-xl"
                >
                  <Link
                    href={`/product/${encodeURIComponent(product.slug)}`}
                    className="flex flex-1 flex-col"
                  >
                    <div className="relative aspect-square overflow-hidden bg-forest-50/70 sm:aspect-[4/3]">
                      {imageUrl ? (
                        <Image
                          src={imageUrl}
                          alt={product.name}
                          fill
                          unoptimized
                          sizes="(max-width:639px) 50vw, (max-width:1023px) 50vw, 33vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-forest-700/60">
                          <ShoppingBasket className="h-6 w-6 sm:h-8 sm:w-8" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-2.5 sm:p-4">
                      <h3 className="line-clamp-2 text-[13px] font-semibold leading-tight text-foreground sm:text-base sm:leading-normal">
                        {product.name}
                      </h3>
                      <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-1.5 tabular-nums sm:gap-2 sm:pt-3">
                        <span className="text-sm font-bold text-primary sm:text-lg">
                          {formatCurrency(prices.current)}
                        </span>
                        {prices.regular !== undefined && (
                          <span className="text-[11px] text-muted-foreground line-through sm:text-sm">
                            {formatCurrency(prices.regular)}
                          </span>
                        )}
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
