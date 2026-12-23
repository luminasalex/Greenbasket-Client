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

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const SHOP_SECTION_PRODUCT_LIMIT = 6;

export function ShopSection() {
  const [products, setProducts] = React.useState<HomepageProduct[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    if (!API_URL) {
      queueMicrotask(() => setIsLoading(false));
      return;
    }

    const controller = new AbortController();
    async function loadProducts() {
      try {
        const response = await fetch(
          `${API_URL}/api/products?limit=${SHOP_SECTION_PRODUCT_LIMIT}&sortBy=newest`,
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
    <section className="border-t border-border/70 py-12 sm:py-14">
      <div className="gb-container">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              Shop
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Explore Groceries
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Featured products are shown above; this section includes the rest of the catalog.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/shop">View all products</Link>
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: SHOP_SECTION_PRODUCT_LIMIT }, (_, index) => (
              <Skeleton key={index} className="h-80 rounded-xl" />
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const imageUrl = product.images?.find(isHttpImageUrl);
              const prices = getProductCardPrices(product);
              return (
                <article
                  key={product.id}
                  className="group overflow-hidden rounded-xl border border-border/80 bg-card shadow-card"
                >
                  <Link href={`/product/${encodeURIComponent(product.slug)}`}>
                    <div className="relative aspect-[4/3] overflow-hidden bg-forest-50/70">
                      {imageUrl ? (
                        <Image
                          src={imageUrl}
                          alt={product.name}
                          fill
                          unoptimized
                          sizes="(max-width:639px) 100vw, (max-width:1023px) 50vw, 33vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-forest-700/60">
                          <ShoppingBasket className="h-8 w-8" />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="line-clamp-2 text-base font-semibold text-foreground">
                        {product.name}
                      </h3>
                      <div className="mt-3 flex items-baseline gap-2 tabular-nums">
                        <span className="text-lg font-bold text-primary">
                          {formatCurrency(prices.current)}
                        </span>
                        {prices.regular !== undefined && (
                          <span className="text-sm text-muted-foreground line-through">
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
          <p className="rounded-xl border border-border/80 bg-white p-8 text-center text-sm text-muted-foreground">
            No shop products are available right now.
          </p>
        )}
      </div>
    </section>
  );
}
