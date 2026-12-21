"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url"

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  discountPrice?: number;
  stock: number;
  images: ImageUrl[];
  isFeatured: boolean;
  unit: string;
}
interface FeaturedProductsState {
  products: Product[];
  isLoading: boolean;
  error: Error | null;
}

async function loadFeaturedProducts(
  apiUrl: string,
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>,
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>,
  setError: React.Dispatch<React.SetStateAction<Error | null>>,
) {
  try {
    setProducts([]);
    setIsLoading(true);
    setError(null);
    const res = await fetch(`${apiUrl}/api/products`, { cache: "no-store" });

    if (!res.ok) {
      throw new Error(`Products fetch failed: ${res.status}`);
    }

    const data = await res.json();
    setProducts(data.data ?? []);
  } catch (err) {
    console.error("Failed to fetch featured products:", err);
    setError(
      err instanceof Error ? err : new Error("Unknown error fetching products"),
    );
  } finally {
    setIsLoading(false);
  }
}

export function FeaturedProducts() {
  const [products, setProducts] = React.useState<Product[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    loadFeaturedProducts(
      process.env.NEXT_PUBLIC_API_URL ?? "",
      setProducts,
      setIsLoading,
      setError,
    );
  }, []);

  // Handle error retry
  const retry = async () => {
    setIsLoading(true);
    setError(null);
    await loadFeaturedProducts(
      process.env.NEXT_PUBLIC_API_URL ?? "",
      setProducts,
      setIsLoading,
      setError,
    );
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 py-12">
        <Skeleton className="h-48 col-span-1 sm:col-span-2 col-span-2" />
        <Skeleton className="h-48 col-span-2 sm:col-span-2 col-span-2" />
        <Skeleton className="h-48 col-span-3 sm:col-span-3 col-span-3" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-12 text-center">
        <h3 className="text-xl font-semibold mb-4">Products</h3>
        <p className="text-gray-600 mb-6">
          Unable to load products at this time.
        </p>
        <Button onClick={retry} variant="outline">
          Retry
        </Button>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="py-12 text-center">
        <h3 className="text-xl font-semibold mb-4">Products</h3>
        <p className="text-gray-600 mb-6">
          No featured products available right now. Check back later!
        </p>
      </div>
    );
  }

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-green-600 mb-8">
          Featured Products
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => {
            const imageUrl = Array.isArray(product.images)
              ? product.images.find(isHttpImageUrl)
              : undefined
            const displayPrice = product.discountPrice
              ? `$${product.discountPrice.toFixed(2)} ${
                  product.comparePrice
                    ? `$${product.comparePrice.toFixed(2)}`
                    : ""
                }`
              : `$${product.price.toFixed(2)}`;

            return (
              <Card
                key={product.id}
                className="hover:shadow-lg transition-shadow"
              >
                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    alt={product.name}
                    width={400}
                    height={250}
                    unoptimized
                    className="aspect-square w-full h-48 object-cover rounded-t-md"
                  />
                ) : (
                  <div className="aspect-square w-full h-48 bg-gray-200 rounded-t-md flex items-center justify-center text-gray-400">
                    No image
                  </div>
                )}

                <div className="p-4">
                  <h3 className="line-clamp-2 text-sm font-medium text-gray-900 mb-2">
                    {product.name}
                  </h3>

                  <p className="text-sm text-gray-500 line-clamp-1">
                    {product.unit}
                  </p>

                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-lg font-bold text-green-600">
                      {displayPrice}
                    </span>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 py-2 text-sm"
                    >
                      Quick View
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
