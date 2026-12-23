"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FeaturedProducts } from "@/components/homepage/featured-products";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";
import {
  formatCurrency,
  getApiErrorMessage,
  type CartMutationResponse,
} from "@/lib/cart-checkout";
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url";

interface Product {
  _id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  discountPrice?: number;
  stock: number;
  images: ImageUrl[];
  isFeatured: boolean;
  unit: string;
  categoryId?: string;
}

interface Category {
  _id: string;
  name: string;
}

export default function ShopPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [searchInput, setSearchInput] = useState("");
  const [cartAction, setCartAction] = useState<{
    productId: string;
    type: "add" | "buy";
  } | null>(null);
  const [state, setState] = useState({
    products: [] as Product[],
    categories: [] as Category[],
    selectedCategory: "",
    sortBy: "price-low",
    searchQuery: "",
    availability: "all" as "all" | "in-stock" | "out-of-stock",
    page: 1,
    total: 0,
    totalPages: 0,
    isLoading: true,
    error: null as Error | null,
  });

  useEffect(() => {
    async function loadProducts() {
      setState((prev) => ({ ...prev, isLoading: true }));
      try {
        const params = new URLSearchParams();
        if (state.selectedCategory)
          params.append("categoryId", state.selectedCategory);
        if (state.sortBy) params.append("sortBy", state.sortBy);
        if (state.searchQuery) params.append("search", state.searchQuery);
        if (state.availability === "in-stock") params.append("minStock", "1");
        if (state.availability === "out-of-stock") params.append("maxStock", "0");
        params.append("page", String(state.page));
        params.append("limit", "12");

        const [data, categories] = await Promise.all([
          api.get<{
            products: Product[];
            total: number;
            totalPages: number;
          }>(`/api/products?${params.toString()}`),
          api.get<Category[]>("/api/categories", { cache: "no-store" }),
        ]);

        setState((prev) => ({
          ...prev,
          products: data.products ?? [],
          categories: categories ?? [],
          selectedCategory: state.selectedCategory,
          sortBy: state.sortBy,
          searchQuery: state.searchQuery,
          availability: state.availability,
          page: state.page,
          total: data.total ?? 0,
          totalPages: data.totalPages ?? 0,
          isLoading: false,
          error: null,
        }));
      } catch (err) {
        console.error("Failed to fetch shop products:", err);
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: err instanceof Error ? err : new Error("Unknown error"),
        }));
      }
    }

    loadProducts();
  }, [
    state.selectedCategory,
    state.sortBy,
    state.searchQuery,
    state.availability,
    state.page,
  ]);

  // Category filter change
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setState((prev) => ({
      ...prev,
      selectedCategory: e.target.value,
      page: 1,
    }));
  };

  // Sort change
  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setState((prev) => ({
      ...prev,
      sortBy: e.target.value as "price-low" | "price-high" | "name" | "newest",
      page: 1,
    }));
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setState((prev) => ({
      ...prev,
      searchQuery: searchInput.trim(),
      page: 1,
    }));
  };

  // Page change
  const handlePageChange = (newPage: number) => {
    setState((prev) => ({ ...prev, page: newPage }));
  };

  const handleCartAction = async (product: Product, buyNow: boolean) => {
    if (!isAuthenticated) {
      const callbackUrl = `/product/${encodeURIComponent(product.slug)}`;
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }

    setCartAction({ productId: product._id, type: buyNow ? "buy" : "add" });
    try {
      await api.post<
        CartMutationResponse,
        { productId: string; quantity: number }
      >("/api/carts", { productId: product._id, quantity: 1 });
      if (buyNow) {
        router.push("/cart");
      } else {
        toast({
          title: "Added to cart",
          description: `${product.name} was added to your cart.`,
        });
      }
    } catch (err) {
      toast({
        title: "Unable to add product",
        description: getApiErrorMessage(err, "Please try again."),
        variant: "destructive",
      });
    } finally {
      setCartAction(null);
    }
  };

  const featuredProductsSection = <FeaturedProducts />;

  if (state.isLoading) {
    return (
      <>
        {featuredProductsSection}
        <div className="py-12">
          <div className="max-w-7xl mx-auto px-4">
            <h2 className="text-3xl font-bold text-green-600 mb-8">Shop</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <Skeleton className="h-48 col-span-1 sm:col-span-2 col-span-2" />
              <Skeleton className="h-48 col-span-2 sm:col-span-2 col-span-2" />
              <Skeleton className="h-48 col-span-3 sm:col-span-3 col-span-3" />
              <Skeleton className="h-48 col-span-3 sm:col-span-3 col-span-3" />
            </div>
          </div>
        </div>
      </>
    );
  }

  if (state.error) {
    return (
      <>
        {featuredProductsSection}
        <div className="py-12 text-center">
          <h2 className="text-3xl font-bold text-green-600 mb-8">Shop</h2>
          <p className="text-gray-600 mb-6">
            Unable to load products at this time.
          </p>
          <Button onClick={() => window.location.reload()} variant="outline">
            Retry
          </Button>
        </div>
      </>
    );
  }

  if (state.products.length === 0) {
    return (
      <>
        {featuredProductsSection}
        <div className="py-12 text-center">
          <h2 className="text-3xl font-bold text-green-600 mb-8">Shop</h2>
          <p className="text-gray-600 mb-6">
            No products found. Try adjusting your filters.
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      {featuredProductsSection}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-green-600 mb-8">Shop</h2>

        {/* Filters Section */}
        <div className="mb-8 rounded-2xl border border-gray-100 p-6">
          <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search products
              </label>
              <div className="flex gap-2">
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  maxLength={200}
                  placeholder="Search groceries..."
                  className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-400"
                />
                <Button type="submit">Search</Button>
              </div>
            </div>
            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <select
                onChange={handleCategoryChange}
                value={state.selectedCategory}
                className="w-full py-2 px-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-400"
              >
                <option value="">All Categories</option>
                {state.categories.map((cat) => (
                  <option
                    key={cat._id}
                    value={cat._id}
                  >
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Availability
              </label>
              <select
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    availability: e.target.value as
                      | "all"
                      | "in-stock"
                      | "out-of-stock",
                    page: 1,
                  }))
                }
                value={state.availability}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-400"
              >
                <option value="all">All products</option>
                <option value="in-stock">In stock</option>
                <option value="out-of-stock">Out of stock</option>
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sort by
              </label>
              <select
                onChange={handleSortChange}
                value={state.sortBy}
                className="w-full py-2 px-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-400"
              >
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name: A-Z</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </form>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {state.products.map((product) => {
            const imageUrl = Array.isArray(product.images)
              ? product.images.find(isHttpImageUrl)
              : undefined;
            const displayPrice = product.discountPrice ?? product.price;

            return (
              <Card
                key={product._id}
                className="overflow-hidden hover:shadow-lg transition-shadow"
              >
                <Link
                  href={`/product/${encodeURIComponent(product.slug)}`}
                  className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green-600"
                >
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={product.name}
                      width={400}
                      height={250}
                      unoptimized
                      className="aspect-square w-full h-48 object-cover"
                    />
                  ) : (
                    <div className="aspect-square w-full h-48 bg-gray-200 flex items-center justify-center text-gray-400">
                      No image
                    </div>
                  )}

                  <div className="p-4">
                    <h3 className="line-clamp-2 text-sm font-medium text-gray-900 mb-2">
                      {product.name}
                    </h3>
                    {product.categoryId && (
                      <p className="text-xs text-gray-500">
                        Category:{" "}
                        {state.categories.find(
                          (category) => category._id === product.categoryId,
                        )?.name ?? "Uncategorized"}
                      </p>
                    )}

                    <p className="text-sm text-gray-500 line-clamp-1">
                      {product.unit}
                    </p>
                    <p
                      className={`mt-2 text-xs font-medium ${
                        product.stock > 0 ? "text-green-700" : "text-red-600"
                      }`}
                    >
                      {product.stock > 0
                        ? `${product.stock} in stock`
                        : "Out of stock"}
                    </p>

                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="text-lg font-bold text-green-600">
                        {formatCurrency(displayPrice)}
                      </span>
                      {product.discountPrice !== undefined &&
                        product.comparePrice !== undefined && (
                          <span className="text-sm text-gray-400 line-through">
                            {formatCurrency(product.comparePrice)}
                          </span>
                        )}
                    </div>
                  </div>
                </Link>
                <div className="grid grid-cols-2 gap-2 px-4 pb-4">
                  <Button
                    variant="outline"
                    onClick={() => handleCartAction(product, false)}
                    disabled={
                      authLoading ||
                      cartAction?.productId === product._id ||
                      product.stock <= 0
                    }
                  >
                    {cartAction?.productId === product._id &&
                    cartAction.type === "add"
                      ? "Adding..."
                      : "Add to Cart"}
                  </Button>
                  <Button
                    onClick={() => handleCartAction(product, true)}
                    disabled={
                      authLoading ||
                      cartAction?.productId === product._id ||
                      product.stock <= 0
                    }
                  >
                    {cartAction?.productId === product._id &&
                    cartAction.type === "buy"
                      ? "Adding..."
                      : "Buy Now"}
                  </Button>
                </div>
                <div className="px-4 pb-4">
                  <Link
                    href={`/product/${encodeURIComponent(product.slug)}`}
                    className="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-green-600 px-4 py-2 text-sm font-medium text-green-700 hover:bg-green-50"
                  >
                    View Details
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Pagination */}
        {state.total > 0 && (
          <div className="mt-8 flex justify-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  page: Math.max(1, prev.page - 1),
                }))
              }
              disabled={state.page <= 1}
            >
              Prev
            </Button>
            <span className="text-gray-600">
              Page {state.page} of {state.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setState((prev) => ({ ...prev, page: prev.page + 1 }))
              }
              disabled={state.page >= state.totalPages}
            >
              Next
            </Button>
          </div>
        )}
        </div>
      </section>
    </>
  );
}
