"use client";

import * as React from "react";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import { Search, ShoppingBasket } from "lucide-react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";
import {
  formatCurrency,
  getApiErrorMessage,
  type CartMutationResponse,
} from "@/lib/cart-checkout";
import { isHttpImageUrl, type ImageUrl } from "@/lib/image-url";
import { getProductCardPrices } from "@/lib/product-pricing";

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
  fixedCategorySlug?: string;
  fixedSubcategorySlug?: string;
}

interface Category {
  id: string;
  slug: string;
  name: string;
  subcategories: Array<{ id: string; slug: string; name: string }>;
}

function ShopPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get("search")?.trim() ?? "";
  const urlFixedCategory = searchParams.get("fixedCategorySlug")?.trim() ?? "";
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [searchInput, setSearchInput] = useState(urlSearch);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [cartAction, setCartAction] = useState<{
    productId: string;
    type: "add" | "buy";
  } | null>(null);
  const requestInFlight = useRef(false);
  const loadMoreTriggered = useRef(false);
  const loadMoreTimer = useRef<number | null>(null);
  const [state, setState] = useState({
    products: [] as Product[],
    categories: [] as Category[],
    selectedCategory: urlFixedCategory,
    selectedSubcategory: "",
    sortBy: "price-low",
    searchQuery: urlSearch,
    availability: "all" as "all" | "in-stock" | "out-of-stock",
    page: 1,
    total: 0,
    totalPages: 0,
    isLoading: true,
    isLoadingMore: false,
    isWaitingForLoadMore: false,
    error: null as Error | null,
  });

  useEffect(() => {
    setSearchInput(urlSearch);
    loadMoreTriggered.current = false;
    setState((prev) => ({
      ...prev,
      searchQuery: urlSearch,
      selectedCategory: urlFixedCategory,
      page: 1,
      products: [],
      isWaitingForLoadMore: false,
    }));
  }, [urlSearch, urlFixedCategory]);

  useEffect(() => {
    const controller = new AbortController();
    requestInFlight.current = true;

    async function loadProducts() {
      const currentPage = state.page;
      setState((prev) => ({
        ...prev,
        isLoading: currentPage === 1,
        isLoadingMore: currentPage > 1,
        error: null,
      }));
      try {
        const params = new URLSearchParams();
        if (state.selectedCategory)
          params.append("fixedCategorySlug", state.selectedCategory);
        if (state.selectedSubcategory)
          params.append("fixedSubcategorySlug", state.selectedSubcategory);
        if (state.sortBy) params.append("sortBy", state.sortBy);
        if (state.searchQuery) params.append("search", state.searchQuery);
        if (state.availability === "in-stock") params.append("minStock", "1");
        if (state.availability === "out-of-stock") params.append("maxStock", "0");
        params.append("page", String(currentPage));
        params.append("limit", "12");

        const [data, categories] = await Promise.all([
          api.get<{
            products: Product[];
            total: number;
            totalPages: number;
          }>(`/api/products?${params.toString()}`, {
            signal: controller.signal,
          }),
          api.get<Category[]>("/api/categories/fixed", { cache: "no-store" }),
        ]);

        setState((prev) => {
          const incoming = data.products ?? [];
          const combined =
            currentPage === 1
              ? incoming
              : [...prev.products, ...incoming].filter(
                  (product, index, products) =>
                    products.findIndex((item) => item._id === product._id) ===
                    index,
                );
          return {
            ...prev,
            products: combined,
            categories: categories ?? [],
            selectedCategory: state.selectedCategory,
            selectedSubcategory: state.selectedSubcategory,
            sortBy: state.sortBy,
            searchQuery: state.searchQuery,
            availability: state.availability,
            page: currentPage,
            total: data.total ?? 0,
            totalPages: data.totalPages ?? 0,
            isLoading: false,
            isLoadingMore: false,
            error: null,
          };
        });
        loadMoreTriggered.current = false;
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Failed to fetch shop products:", err);
        setState((prev) => ({
          ...prev,
          isLoading: false,
          isLoadingMore: false,
          error: err instanceof Error ? err : new Error("Unknown error"),
        }));
        loadMoreTriggered.current = false;
      } finally {
        requestInFlight.current = false;
      }
    }

    void loadProducts();
    return () => {
      requestInFlight.current = false;
      controller.abort();
    };
  }, [
    state.selectedCategory,
    state.selectedSubcategory,
    state.sortBy,
    state.searchQuery,
    state.availability,
    state.page,
  ]);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || state.isLoading || state.isLoadingMore) return;
    if (state.page >= state.totalPages) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          !requestInFlight.current &&
          !loadMoreTriggered.current
        ) {
          loadMoreTriggered.current = true;
          setState((prev) => ({ ...prev, isWaitingForLoadMore: true }));
          loadMoreTimer.current = window.setTimeout(() => {
            loadMoreTimer.current = null;
            setState((prev) =>
              prev.page < prev.totalPages
                ? { ...prev, isWaitingForLoadMore: false, page: prev.page + 1 }
                : { ...prev, isWaitingForLoadMore: false },
            );
          }, 2000);
        }
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      if (loadMoreTimer.current !== null) {
        window.clearTimeout(loadMoreTimer.current);
        loadMoreTimer.current = null;
      }
    };
  }, [state.isLoading, state.isLoadingMore, state.page, state.totalPages]);

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setState((prev) => ({
      ...prev,
      selectedCategory: e.target.value,
      selectedSubcategory: "",
      page: 1,
      isWaitingForLoadMore: false,
    }));
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setState((prev) => ({
      ...prev,
      sortBy: e.target.value as "price-low" | "price-high" | "name" | "newest",
      page: 1,
      isWaitingForLoadMore: false,
    }));
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setState((prev) => ({
      ...prev,
      searchQuery: searchInput.trim(),
      page: 1,
      isWaitingForLoadMore: false,
    }));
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
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("greenbasket:cart-updated"));
      }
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

  if (state.isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1">
          <section className="py-5 md:py-10">
            <div className="gb-container">
              <div className="mb-4 md:mb-6">
                <h1 className="font-display text-xl font-semibold tracking-tight text-foreground md:text-3xl">
                  Shop All Groceries
                </h1>
                <p className="mt-1 text-xs text-muted-foreground md:mt-1.5 md:text-sm">
                  Loading available products...
                </p>
              </div>
              <Skeleton className="mb-4 h-24 w-full rounded-xl md:mb-6 md:h-24" />
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                <Skeleton className="h-56 rounded-xl sm:h-72" />
                <Skeleton className="h-56 rounded-xl sm:h-72" />
                <Skeleton className="h-56 rounded-xl sm:h-72" />
                <Skeleton className="h-56 rounded-xl sm:h-72" />
                <Skeleton className="hidden h-72 rounded-xl xl:block" />
                <Skeleton className="hidden h-72 rounded-xl 2xl:block" />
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
        <section className="border-t border-border/70 py-5 md:py-10">
          <div className="gb-container">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2 md:mb-6 md:gap-4">
              <div>
                <p className="hidden text-[11px] font-semibold uppercase tracking-[0.16em] text-primary md:block">
                  Fresh Catalog
                </p>
                <h1 className="font-display text-xl font-semibold tracking-tight text-foreground md:mt-0.5 md:text-3xl">
                  Shop All Groceries
                </h1>
                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums md:mt-1 md:text-sm">
                  Showing {state.products.length} of {state.total} products
                </p>
              </div>
            </div>

            {state.categories.length > 0 && (
              <div
                aria-label="Quick category filter"
                className="no-scrollbar -mx-3 mb-3 flex snap-x gap-1.5 overflow-x-auto px-3 pb-0.5 sm:hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      selectedCategory: "",
                      selectedSubcategory: "",
                      page: 1,
                      isWaitingForLoadMore: false,
                    }))
                  }
                  className={`shrink-0 snap-start rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    state.selectedCategory === ""
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-white text-foreground"
                  }`}
                >
                  All
                </button>
                {state.categories.map((cat) => {
                  const active = state.selectedCategory === cat.slug;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          selectedCategory: cat.slug,
                          selectedSubcategory: "",
                          page: 1,
                          isWaitingForLoadMore: false,
                        }))
                      }
                      className={`shrink-0 snap-start rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-white text-foreground"
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mb-4 rounded-xl border border-border/80 bg-white p-3 shadow-card md:mb-6 md:rounded-2xl md:border-forest-200/70 md:p-5 md:shadow-soft">
              <form
                onSubmit={handleSearch}
                className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-5"
              >
                <div className="col-span-2 min-w-0 sm:col-span-1">
                  <label
                    htmlFor="shop-search"
                    className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:mb-1.5 sm:text-xs"
                  >
                    Search products
                  </label>
                  <div className="flex gap-1.5 sm:gap-2">
                    <div className="relative min-w-0 flex-1">
                      <Search
                        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground sm:left-3 sm:h-4 sm:w-4"
                        aria-hidden="true"
                      />
                      <input
                        id="shop-search"
                        type="search"
                        value={searchInput}
                        onChange={(event) => setSearchInput(event.target.value)}
                        maxLength={200}
                        placeholder="Search groceries..."
                        className="gb-field h-9 pl-8 text-[13px] sm:h-11 sm:pl-9 sm:text-sm"
                      />
                    </div>
                    <Button
                      type="submit"
                      className="h-9 shrink-0 px-3 text-xs sm:h-11 sm:px-4 sm:text-sm"
                    >
                      Search
                    </Button>
                  </div>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="shop-subcategory"
                    className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:mb-1.5 sm:text-xs"
                  >
                    Subcategory
                  </label>
                  <select
                    id="shop-subcategory"
                    value={state.selectedSubcategory}
                    disabled={!state.selectedCategory}
                    onChange={(event) =>
                      setState((prev) => ({
                        ...prev,
                        selectedSubcategory: event.target.value,
                        page: 1,
                        isWaitingForLoadMore: false,
                      }))
                    }
                    className="gb-select h-9 text-xs sm:h-11 sm:text-sm"
                  >
                    <option value="">All subcategories</option>
                    {state.categories
                      .find((category) => category.slug === state.selectedCategory)
                      ?.subcategories.map((subcategory) => (
                        <option key={subcategory.id} value={subcategory.slug}>
                          {subcategory.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="shop-category"
                    className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:mb-1.5 sm:text-xs"
                  >
                    Category
                  </label>
                  <select
                    id="shop-category"
                    onChange={handleCategoryChange}
                    value={state.selectedCategory}
                    className="gb-select h-9 text-xs sm:h-11 sm:text-sm"
                  >
                    <option value="">All Categories</option>
                    {state.categories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="shop-availability"
                    className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:mb-1.5 sm:text-xs"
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
                        isWaitingForLoadMore: false,
                      }))
                    }
                    value={state.availability}
                    className="gb-select h-9 text-xs sm:h-11 sm:text-sm"
                  >
                    <option value="all">All products</option>
                    <option value="in-stock">In stock</option>
                    <option value="out-of-stock">Out of stock</option>
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="shop-sort"
                    className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:mb-1.5 sm:text-xs"
                  >
                    Sort by
                  </label>
                  <select
                    id="shop-sort"
                    onChange={handleSortChange}
                    value={state.sortBy}
                    className="gb-select h-9 text-xs sm:h-11 sm:text-sm"
                  >
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="name">Name: A-Z</option>
                    <option value="newest">Newest</option>
                  </select>
                </div>
              </form>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
              {state.products.map((product) => {
                const imageUrl = Array.isArray(product.images)
                  ? product.images.find(isHttpImageUrl)
                  : undefined;
                const prices = getProductCardPrices(product);
                const discountPercent =
                  prices.regular !== undefined && prices.regular > prices.current
                    ? Math.max(
                        1,
                        Math.round(
                          ((prices.regular - prices.current) / prices.regular) * 100,
                        ),
                      )
                    : undefined;
                const lowStock = product.stock > 0 && product.stock <= 5;
                const categoryName = (product as Product & { fixedCategorySlug?: string })
                  .fixedCategorySlug
                  ? (state.categories.find(
                      (category) =>
                        category.slug ===
                        (product as Product & { fixedCategorySlug?: string })
                          .fixedCategorySlug,
                    )?.name ?? "Uncategorized")
                  : null;

                return (
                  <Card
                    key={product._id}
                    className="group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-forest-300/80 hover:shadow-card-hover"
                  >
                    <Link
                      href={`/product/${encodeURIComponent(product.slug)}`}
                      className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-forest-50/70 sm:aspect-[4/3]">
                        {imageUrl ? (
                          <Image
                            src={imageUrl}
                            alt={product.name}
                            fill
                            unoptimized
                            sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, (max-width: 1439px) 25vw, 18vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-forest-700/60 sm:gap-1.5">
                            <ShoppingBasket
                              className="h-6 w-6 sm:h-8 sm:w-8"
                              aria-hidden="true"
                            />
                            <span className="text-[11px] font-medium sm:text-xs">No image</span>
                          </div>
                        )}
                        {discountPercent !== undefined && (
                          <span className="absolute left-2 top-2 rounded-md bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm md:px-2 md:text-[11px]">
                            -{discountPercent}%
                          </span>
                        )}
                        {lowStock && (
                          <span className="absolute right-2 top-2 hidden rounded-md bg-amber-500/95 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-sm md:inline-block">
                            Low stock
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-2.5 md:p-3.5">
                        <h2 className="line-clamp-2 text-[13px] font-semibold leading-tight text-foreground md:min-h-[2.5rem] md:text-sm md:leading-snug">
                          {product.name}
                        </h2>

                        <p className="mt-1 line-clamp-1 text-[10px] text-muted-foreground md:mt-1 md:text-xs">
                          {[categoryName, product.unit]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>

                        <p
                          className={`mt-1 text-[10px] font-semibold tabular-nums md:mt-1.5 md:text-xs ${
                            product.stock > 0
                              ? "text-forest-700"
                              : "text-destructive"
                          }`}
                        >
                          {product.stock > 0
                            ? `${product.stock} in stock`
                            : "Out of stock"}
                        </p>

                        <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-2 tabular-nums md:gap-2 md:pt-2.5">
                          <span className="text-sm font-bold text-primary md:text-base">
                            {formatCurrency(prices.current)}
                          </span>
                          {prices.regular !== undefined && (
                            <span className="text-[11px] text-muted-foreground line-through md:text-xs">
                              {formatCurrency(prices.regular)}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>

                    <div className="border-t border-border/60 bg-background/40 p-2 md:p-3">
                      <div className="grid grid-cols-2 gap-1.5 md:gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 whitespace-nowrap px-1.5 text-[11px] md:h-9 md:px-2 md:text-[11px] xl:text-xs"
                          onClick={() => handleCartAction(product, false)}
                          disabled={
                            authLoading ||
                            cartAction?.productId === product._id ||
                            product.stock <= 0
                          }
                        >
                          {cartAction?.productId === product._id &&
                          cartAction.type === "add" ? (
                            "..."
                          ) : (
                            <>
                              <span className="sm:hidden">Add</span>
                              <span className="hidden sm:inline">Add to Cart</span>
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          className="h-8 whitespace-nowrap px-1.5 text-[11px] md:h-9 md:px-2 md:text-[11px] xl:text-xs"
                          onClick={() => handleCartAction(product, true)}
                          disabled={
                            authLoading ||
                            cartAction?.productId === product._id ||
                            product.stock <= 0
                          }
                        >
                          {cartAction?.productId === product._id &&
                          cartAction.type === "buy" ? (
                            "..."
                          ) : (
                            <>
                              <span className="sm:hidden">Buy</span>
                              <span className="hidden sm:inline">Buy Now</span>
                            </>
                          )}
                        </Button>
                      </div>
                      <Link
                        href={`/product/${encodeURIComponent(product.slug)}`}
                        className="mt-1.5 inline-flex h-7 w-full items-center justify-center rounded-lg text-[11px] font-semibold text-primary transition-colors hover:bg-forest-50 hover:text-forest-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:mt-1.5 md:h-8 md:text-xs"
                      >
                        View Details
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>

            <div ref={loadMoreRef} className="mt-8 text-center">
              {state.isWaitingForLoadMore ? (
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-forest-200 border-t-primary" />
                  Loading next products...
                </div>
              ) : state.isLoadingMore ? (
                <p className="text-sm text-muted-foreground">Loading more products...</p>
              ) : state.page < state.totalPages ? (
                <p className="text-sm text-muted-foreground">Scroll to load more</p>
              ) : (
                state.total > 0 && (
                  <p className="text-sm text-muted-foreground">
                    All {state.total} products loaded
                  </p>
                )
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default function ShopPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Skeleton className="h-64 w-full max-w-5xl rounded-xl" />
        </div>
      }
    >
      <ShopPageContent />
    </React.Suspense>
  );
}
