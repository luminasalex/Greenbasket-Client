"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Search, ShoppingBasket } from "lucide-react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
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
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1">
          {featuredProductsSection}
          <section className="py-10 sm:py-12">
            <div className="gb-container">
              <div className="mb-8">
                <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
                  Shop All Groceries
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Loading available products...
                </p>
              </div>
              <Skeleton className="mb-8 h-28 w-full rounded-xl" />
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-80 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
                <Skeleton className="h-80 rounded-xl" />
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1">
          {featuredProductsSection}
          <section className="py-12">
            <div className="gb-container">
              <div className="mx-auto max-w-lg rounded-xl border border-border/80 bg-white px-6 py-12 text-center shadow-card">
                <h1 className="font-display text-2xl font-semibold text-foreground">
                  Shop All Groceries
                </h1>
                <p className="mt-2 mb-6 text-sm text-muted-foreground">
                  Unable to load products at this time.
                </p>
                <Button
                  onClick={() => window.location.reload()}
                  variant="outline"
                >
                  Retry
                </Button>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  if (state.products.length === 0) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1">
          {featuredProductsSection}
          <section className="py-12">
            <div className="gb-container">
              <div className="mx-auto max-w-lg rounded-xl border border-border/80 bg-white px-6 py-12 text-center shadow-card">
                <ShoppingBasket
                  className="mx-auto mb-3 h-9 w-9 text-forest-700/60"
                  aria-hidden="true"
                />
                <h1 className="font-display text-2xl font-semibold text-foreground">
                  No Products Found
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  No products found. Try adjusting your filters.
                </p>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">
        {featuredProductsSection}
        <section className="border-t border-border/70 py-10 sm:py-14">
          <div className="gb-container">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  Shop All Groceries
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground tabular-nums">
                  Showing {state.products.length} of {state.total} products
                </p>
              </div>
            </div>

            {/* Filters Section */}
            <div className="mb-8 rounded-xl border border-border/80 bg-white p-5 shadow-card sm:p-6">
              <form
                onSubmit={handleSearch}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                <div className="min-w-0">
                  <label
                    htmlFor="shop-search"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Search products
                  </label>
                  <div className="flex gap-2">
                    <div className="relative min-w-0 flex-1">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <input
                        id="shop-search"
                        type="search"
                        value={searchInput}
                        onChange={(event) => setSearchInput(event.target.value)}
                        maxLength={200}
                        placeholder="Search groceries..."
                        className="gb-field pl-9"
                      />
                    </div>
                    <Button type="submit" className="h-11 shrink-0 px-4">
                      Search
                    </Button>
                  </div>
                </div>

                {/* Category Filter */}
                <div className="min-w-0">
                  <label
                    htmlFor="shop-category"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Category
                  </label>
                  <select
                    id="shop-category"
                    onChange={handleCategoryChange}
                    value={state.selectedCategory}
                    className="gb-select"
                  >
                    <option value="">All Categories</option>
                    {state.categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="shop-availability"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Availability
                  </label>
                  <select
                    id="shop-availability"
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
                    className="gb-select"
                  >
                    <option value="all">All products</option>
                    <option value="in-stock">In stock</option>
                    <option value="out-of-stock">Out of stock</option>
                  </select>
                </div>

                {/* Sort By */}
                <div className="min-w-0">
                  <label
                    htmlFor="shop-sort"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Sort by
                  </label>
                  <select
                    id="shop-sort"
                    onChange={handleSortChange}
                    value={state.sortBy}
                    className="gb-select"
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
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {state.products.map((product) => {
                const imageUrl = Array.isArray(product.images)
                  ? product.images.find(isHttpImageUrl)
                  : undefined;
                const displayPrice = product.discountPrice ?? product.price;
                const categoryName = product.categoryId
                  ? (state.categories.find(
                      (category) => category._id === product.categoryId,
                    )?.name ?? "Uncategorized")
                  : null;

                return (
                  <Card
                    key={product._id}
                    className="group flex flex-col overflow-hidden transition-all hover:border-forest-200 hover:shadow-card-hover"
                  >
                    <Link
                      href={`/product/${encodeURIComponent(product.slug)}`}
                      className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-forest-50/70">
                        {imageUrl ? (
                          <Image
                            src={imageUrl}
                            alt={product.name}
                            fill
                            unoptimized
                            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-forest-700/60">
                            <ShoppingBasket
                              className="h-8 w-8"
                              aria-hidden="true"
                            />
                            <span className="text-xs font-medium">No image</span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-4 sm:p-5">
                        <h2 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
                          {product.name}
                        </h2>

                        <p className="mt-1.5 line-clamp-1 text-xs text-muted-foreground">
                          {[categoryName, product.unit]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>

                        <p
                          className={`mt-2 text-xs font-semibold tabular-nums ${
                            product.stock > 0
                              ? "text-forest-700"
                              : "text-destructive"
                          }`}
                        >
                          {product.stock > 0
                            ? `${product.stock} in stock`
                            : "Out of stock"}
                        </p>

                        <div className="mt-auto flex items-baseline gap-2 pt-3 tabular-nums">
                          <span className="text-lg font-bold text-primary">
                            {formatCurrency(displayPrice)}
                          </span>
                          {product.discountPrice !== undefined &&
                            product.comparePrice !== undefined && (
                              <span className="text-sm text-muted-foreground line-through">
                                {formatCurrency(product.comparePrice)}
                              </span>
                            )}
                        </div>
                      </div>
                    </Link>

                    <div className="border-t border-border/60 bg-background/40 p-4">
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-10 whitespace-nowrap"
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
                          size="sm"
                          className="h-10 whitespace-nowrap"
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
                      <Link
                        href={`/product/${encodeURIComponent(product.slug)}`}
                        className="mt-2 inline-flex h-9 w-full items-center justify-center rounded-lg text-xs font-semibold text-primary transition-colors hover:bg-forest-50 hover:text-forest-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
              <div className="mt-10 flex items-center justify-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-10 gap-1"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      page: Math.max(1, prev.page - 1),
                    }))
                  }
                  disabled={state.page <= 1}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Prev
                </Button>
                <span className="px-2 text-sm font-medium text-muted-foreground tabular-nums">
                  Page {state.page} of {state.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-10 gap-1"
                  onClick={() =>
                    setState((prev) => ({ ...prev, page: prev.page + 1 }))
                  }
                  disabled={state.page >= state.totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
