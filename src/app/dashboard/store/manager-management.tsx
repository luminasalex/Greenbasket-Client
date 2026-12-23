"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Eye,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/use-toast";
import { api } from "@/lib/api";
import { formatCurrency, getApiErrorMessage } from "@/lib/cart-checkout";
import {
  EMPTY_MANAGER_ORDER_FILTERS,
  EMPTY_MANAGER_PRODUCT_FILTERS,
  availableManagerOrderActions,
  managerOrderActionUnavailableMessage,
  managerOrderFiltersSchema,
  buildManagerOrdersUrl,
  buildManagerProductPayload,
  buildManagerProductsUrl,
  managerOrderProgress,
  managerOrderRecordSchema,
  managerOrdersPageSchema,
  managerCategoryCatalogSchema,
  managerCategoryOptionSchema,
  managerCategoryOptionsSchema,
  managerProductFormSchema,
  managerProductFiltersSchema,
  managerProductFormValues,
  managerProductRecordSchema,
  managerProductsPageSchema,
  stockAdjustmentSchema,
  MANAGER_ORDER_FLOW,
  type ManagerOrderFilters,
  type ManagerOrderRecord,
  type ManagerCategoryCatalogOption,
  type ManagerCategoryOption,
  type ManagerProductFilters,
  type ManagerProductRecord,
} from "@/lib/manager-management";
import { PRODUCT_UNITS } from "@/lib/product-management-schema";
import type { ManagerOrderStatus } from "@/lib/manager-dashboard";

const PAGE_SIZE = 10;
const SELECT_CLASS = "gb-select min-h-10 w-full";
const TEXTAREA_CLASS = "gb-field min-h-[5.5rem] w-full py-2.5";

const ORDER_STATUS_LABELS: Record<ManagerOrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  ready_for_delivery: "Ready for delivery",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const PAYMENT_STATUS_LABELS = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
} as const;

const PAYMENT_PROVIDER_LABELS = {
  cod: "Cash on delivery",
  sslcommerz: "SSLCommerz",
} as const;

type ResourceState<T> =
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; message: string };

type MutationFeedback = { kind: "success" | "error"; message: string } | null;

interface ManagerPage<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50/90 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {message}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="shrink-0 whitespace-nowrap bg-white"
        onClick={onRetry}
      >
        <RefreshCw aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

function TableLoading({ columns }: { columns: number }) {
  return (
    <div className="space-y-4 p-5" role="status">
      <span className="sr-only">Loading manager records...</span>
      {Array.from({ length: 5 }, (_, row) => (
        <div key={row} className="flex gap-4">
          {Array.from({ length: columns }, (_, column) => (
            <Skeleton key={column} className="h-9 flex-1 rounded-md" />
          ))}
        </div>
      ))}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="px-6 py-12 text-center text-sm text-panel-gray"
    >
      {message}
    </div>
  );
}

function Feedback({ feedback }: { feedback: MutationFeedback }) {
  if (!feedback) return null;
  return (
    <p
      className={`border-t px-5 py-3.5 text-sm font-medium ${
        feedback.kind === "error"
          ? "border-red-100 bg-red-50 text-red-800"
          : "border-panel-fresh/20 bg-panel-fresh/10 text-panel-forest"
      }`}
      role={feedback.kind === "error" ? "alert" : "status"}
      aria-live="polite"
    >
      {feedback.message}
    </p>
  );
}

function ServerPagination<T>({
  data,
  onPageChange,
}: {
  data: ManagerPage<T>;
  onPageChange: (page: number) => void;
}) {
  if (data.totalPages <= 1) return null;
  const first = (data.page - 1) * PAGE_SIZE + 1;
  const last = Math.min(data.page * PAGE_SIZE, data.total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-panel-canvas/60 px-5 py-3.5">
      <p className="text-xs font-medium tabular-nums text-panel-gray sm:text-sm" aria-live="polite">
        Showing {first}–{last} of {formatNumber(data.total)} · Page {data.page}{" "}
        of {data.totalPages}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="bg-white"
          disabled={data.page <= 1}
          onClick={() => onPageChange(data.page - 1)}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="bg-white"
          disabled={data.page >= data.totalPages}
          onClick={() => onPageChange(data.page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

function ProductEditor({
  product,
  onClose,
  onSaved,
}: {
  product: ManagerProductRecord | null;
  onClose: () => void;
  onSaved: (product: ManagerProductRecord) => void;
}) {
  const [values, setValues] = useState(() =>
    managerProductFormValues(product ?? undefined),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [requestError, setRequestError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [categoryState, setCategoryState] = useState<
    ResourceState<{
      categories: ManagerCategoryOption[];
      catalog: ManagerCategoryCatalogOption[];
    }>
  >({ status: "loading" });
  const [categoryAttempt, setCategoryAttempt] = useState(0);
  const [categorySearch, setCategorySearch] = useState("");
  const [addingCategorySlug, setAddingCategorySlug] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get<unknown>("/api/manager/categories", { cache: "no-store" }),
      api.get<unknown>("/api/manager/categories/catalog", {
        cache: "no-store",
      }),
    ])
      .then(([categoriesResponse, catalogResponse]) => {
        const categories = managerCategoryOptionsSchema.safeParse(
          categoriesResponse,
        );
        const catalog = managerCategoryCatalogSchema.safeParse(catalogResponse);
        if (!categories.success || !catalog.success) {
          throw new Error("Unexpected categories response from the server.");
        }
        if (!cancelled) {
          setCategoryState({
            status: "success",
            data: { categories: categories.data, catalog: catalog.data },
          });
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setCategoryState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "Unable to load categories for this store.",
          ),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [categoryAttempt]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setRequestError(null);
    const parsed = managerProductFormSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        nextErrors[key] ??= issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const payload = buildManagerProductPayload(parsed.data, product !== null);
      const response = product
        ? await api.put<unknown, typeof payload>(
            `/api/manager/products/${encodeURIComponent(product._id)}`,
            payload,
          )
        : await api.post<unknown, typeof payload>(
            "/api/manager/products",
            payload,
          );
      onSaved(managerProductRecordSchema.parse(response));
    } catch (error) {
      setRequestError(
        getApiErrorMessage(error, "Unable to save this product."),
      );
    } finally {
      setSaving(false);
    }
  };

  const updateValue = <K extends keyof typeof values>(
    key: K,
    value: (typeof values)[K],
  ) => setValues((current) => ({ ...current, [key]: value }));

  const handleAddCommonCategory = async (
    template: ManagerCategoryCatalogOption,
  ) => {
    if (addingCategorySlug !== null) return;
    setAddingCategorySlug(template.slug);
    try {
      const response = await api.post<unknown, { slug: string }>(
        "/api/manager/categories",
        { slug: template.slug },
      );
      const result = managerCategoryOptionSchema.safeParse(response);
      if (!result.success) {
        throw new Error("Unexpected category response from the server.");
      }

      setCategoryState((current) =>
        current.status === "success"
          ? {
              status: "success",
              data: {
                ...current.data,
                categories: [
                  ...current.data.categories.filter(
                    (category) => category._id !== result.data._id,
                  ),
                  result.data,
                ].sort((left, right) => left.name.localeCompare(right.name)),
              },
            }
          : current,
      );
      updateValue("categoryId", result.data._id);
      setCategorySearch("");
      toast({
        title: "Category added",
        description: `${result.data.name} is ready to use for this product.`,
      });
    } catch (error) {
      toast({
        title: "Unable to add category",
        description: getApiErrorMessage(
          error,
          "Please try again.",
        ),
        variant: "destructive",
      });
    } finally {
      setAddingCategorySlug(null);
    }
  };

  const categoryQuery = categorySearch.trim().toLowerCase();
  const matchingCommonCategories =
    categoryState.status === "success" && categoryQuery
      ? categoryState.data.catalog.filter(
          (category) =>
            (category.name.toLowerCase().includes(categoryQuery) ||
              category.slug.includes(categoryQuery)) &&
            !categoryState.data.categories.some(
              (storeCategory) => storeCategory.slug === category.slug,
            ),
        )
      : [];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border-slate-200/90 sm:max-w-2xl">
        <DialogHeader className="border-b border-slate-100 pb-4">
          <DialogTitle className="font-display text-xl text-slate-950">
            {product ? "Edit product" : "Create product"}
          </DialogTitle>
          <DialogDescription className="text-panel-gray">
            Product changes are limited to the store assigned to your verified
            manager profile.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4 pt-1" onSubmit={(event) => void submit(event)}>
          {requestError && (
            <p
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800"
              role="alert"
            >
              {requestError}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
              Product name
              <Input
                value={values.name}
                maxLength={160}
                onChange={(event) =>
                  updateValue("name", event.currentTarget.value)
                }
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name ? "product-name-error" : undefined
                }
              />
              {fieldErrors.name && (
                <span
                  id="product-name-error"
                  className="block text-xs text-red-700"
                >
                  {fieldErrors.name}
                </span>
              )}
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
              Description
              <textarea
                className={TEXTAREA_CLASS}
                value={values.description}
                maxLength={2000}
                rows={3}
                onChange={(event) =>
                  updateValue("description", event.currentTarget.value)
                }
                aria-invalid={Boolean(fieldErrors.description)}
              />
              {fieldErrors.description && (
                <span className="block text-xs text-red-700">
                  {fieldErrors.description}
                </span>
              )}
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
              Product image URLs
              <textarea
                className={TEXTAREA_CLASS}
                value={values.imageUrlsText}
                placeholder="https://example.com/product-image.jpg"
                rows={3}
                aria-required="true"
                onChange={(event) =>
                  updateValue("imageUrlsText", event.currentTarget.value)
                }
                aria-invalid={Boolean(fieldErrors.imageUrlsText)}
                aria-describedby={
                  fieldErrors.imageUrlsText
                    ? "product-image-help product-image-error"
                    : "product-image-help"
                }
              />
              <span
                id="product-image-help"
                className="block text-xs font-normal text-slate-500"
              >
                Required: add 1–5 public HTTP(S) image URLs, one per line. The
                first image appears in the customer catalog and product page.
              </span>
              {fieldErrors.imageUrlsText && (
                <span
                  id="product-image-error"
                  className="block text-xs text-red-700"
                >
                  {fieldErrors.imageUrlsText}
                </span>
              )}
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Price
              <Input
                type="number"
                min="0"
                step="0.01"
                value={values.price}
                onChange={(event) =>
                  updateValue("price", event.currentTarget.value)
                }
                aria-invalid={Boolean(fieldErrors.price)}
              />
              {fieldErrors.price && (
                <span className="block text-xs text-red-700">
                  {fieldErrors.price}
                </span>
              )}
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Discount price
              <Input
                type="number"
                min="0"
                step="0.01"
                value={values.discountPrice}
                onChange={(event) =>
                  updateValue("discountPrice", event.currentTarget.value)
                }
                aria-invalid={Boolean(fieldErrors.discountPrice)}
                aria-describedby="discount-price-help"
              />
              <span
                id="discount-price-help"
                className="block text-xs font-normal text-slate-500"
              >
                {product
                  ? "Leave blank to keep the current discount; the API has no clear operation."
                  : "Optional. Leave blank for no discount."}
              </span>
              {fieldErrors.discountPrice && (
                <span className="block text-xs text-red-700">
                  {fieldErrors.discountPrice}
                </span>
              )}
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Stock
              <Input
                type="number"
                min="0"
                step="1"
                value={values.stock}
                disabled={product !== null}
                onChange={(event) =>
                  updateValue("stock", event.currentTarget.value)
                }
                aria-invalid={Boolean(fieldErrors.stock)}
              />
              <span className="block text-xs font-normal text-slate-500">
                {product
                  ? "Use the stock adjustment action to change inventory."
                  : "Initial available quantity"}
              </span>
              {fieldErrors.stock && (
                <span className="block text-xs text-red-700">
                  {fieldErrors.stock}
                </span>
              )}
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Unit
              <select
                className={`w-full ${SELECT_CLASS}`}
                value={values.unit}
                onChange={(event) =>
                  updateValue(
                    "unit",
                    event.currentTarget.value as (typeof PRODUCT_UNITS)[number],
                  )
                }
              >
                {PRODUCT_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
              Category
              <select
                className={`w-full ${SELECT_CLASS}`}
                value={values.categoryId}
                disabled={categoryState.status !== "success"}
                onChange={(event) => updateValue("categoryId", event.currentTarget.value)}
                aria-invalid={Boolean(fieldErrors.categoryId)}
                aria-describedby="category-select-help"
              >
                <option value="">No category</option>
                {product &&
                  values.categoryId &&
                  categoryState.status === "success" &&
                  !categoryState.data.categories.some(
                    (category) => category._id === values.categoryId,
                  ) && (
                    <option value={values.categoryId}>
                      Current category (unavailable)
                    </option>
                  )}
                {categoryState.status === "success" &&
                    categoryState.data.categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
              </select>
              <span
                id="category-select-help"
                className="block text-xs font-normal text-slate-500"
              >
                {categoryState.status === "loading"
                  ? "Loading store categories..."
                  : categoryState.status === "success" &&
                      categoryState.data.categories.length === 0
                    ? "No active categories are available for this store."
                    : "Choose a category assigned to your store, or leave as no category."}
              </span>
              {fieldErrors.categoryId && (
                <span className="block text-xs text-red-700">
                  {fieldErrors.categoryId}
                </span>
              )}
            </label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
              Search common categories to add
              <Input
                value={categorySearch}
                disabled={
                  categoryState.status !== "success" ||
                  addingCategorySlug !== null
                }
                placeholder="Search e.g. Fresh Produce"
                onChange={(event) =>
                  setCategorySearch(event.currentTarget.value)
                }
                aria-describedby="common-category-help"
              />
              <span
                id="common-category-help"
                className="block text-xs font-normal text-slate-500"
              >
                Choose a result to add that standard category to your store and
                assign it to this product.
              </span>
            </label>
            {categoryQuery && categoryState.status === "success" && (
              <div
                className="sm:col-span-2"
                aria-live="polite"
                aria-label="Common category search results"
              >
                {matchingCommonCategories.length > 0 ? (
                  <ul className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-slate-200 p-2">
                    {matchingCommonCategories.map((category) => (
                      <li key={category.slug}>
                        <button
                          type="button"
                          className="w-full rounded px-3 py-2 text-left text-sm text-slate-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
                          disabled={addingCategorySlug !== null}
                          onClick={() =>
                            void handleAddCommonCategory(category)
                          }
                        >
                          {addingCategorySlug === category.slug
                            ? `Adding ${category.name}...`
                            : `Add ${category.name}`}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-500">
                    No new common categories match this search.
                  </p>
                )}
              </div>
            )}
            {categoryState.status === "error" && (
              <div className="sm:col-span-2">
                <ErrorState
                  message={categoryState.message}
                  onRetry={() => setCategoryAttempt((attempt) => attempt + 1)}
                />
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-6 border-t border-slate-100 pt-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 accent-panel-forest"
                checked={values.isActive}
                onChange={(event) =>
                  updateValue("isActive", event.currentTarget.checked)
                }
              />
              Active
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 accent-panel-forest"
                checked={values.isFeatured}
                onChange={(event) =>
                  updateValue("isFeatured", event.currentTarget.checked)
                }
              />
              Featured
            </label>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-panel-forest text-white hover:bg-panel-deep"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : product
                  ? "Save changes"
                  : "Create product"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StockAdjustmentDialog({
  product,
  onClose,
  onAdjusted,
}: {
  product: ManagerProductRecord | null;
  onClose: () => void;
  onAdjusted: () => void;
}) {
  const [adjustment, setAdjustment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const parsed = stockAdjustmentSchema.safeParse(adjustment);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid adjustment.");
      return;
    }
    if (!product) return;

    setSaving(true);
    try {
      const response = await api.patch<unknown, { adjustment: number }>(
        `/api/manager/products/${encodeURIComponent(product._id)}/stock`,
        { adjustment: parsed.data },
      );
      managerProductRecordSchema.parse(response);
      onAdjusted();
    } catch (cause) {
      setError(getApiErrorMessage(cause, "Unable to adjust product stock."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={product !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="rounded-2xl border-slate-200/90 sm:max-w-md">
        <DialogHeader className="border-b border-slate-100 pb-4">
          <DialogTitle className="font-display text-xl text-slate-950">
            Adjust stock
          </DialogTitle>
          <DialogDescription className="text-panel-gray">
            {product?.name}: current stock {product?.stock ?? 0}. Use a positive
            number to add stock or a negative number to reduce it.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4 pt-1" onSubmit={(event) => void submit(event)}>
          <label className="block space-y-1.5 text-sm font-medium text-slate-700">
            Stock adjustment
            <Input
              type="number"
              step="1"
              className="gb-field tabular-nums"
              value={adjustment}
              onChange={(event) => setAdjustment(event.currentTarget.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "stock-adjustment-error" : undefined}
            />
          </label>
          {error && (
            <p
              id="stock-adjustment-error"
              className="text-sm font-medium text-red-700"
              role="alert"
            >
              {error}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-panel-forest text-white hover:bg-panel-deep"
              disabled={saving || !product}
            >
              {saving ? "Adjusting..." : "Apply adjustment"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ProductsPanel() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<ManagerProductFilters>(
    EMPTY_MANAGER_PRODUCT_FILTERS,
  );
  const [filterDraft, setFilterDraft] = useState<ManagerProductFilters>(
    EMPTY_MANAGER_PRODUCT_FILTERS,
  );
  const [filterError, setFilterError] = useState<string | null>(null);
  const [products, setProducts] = useState<{
    queryKey: string;
    state: ResourceState<ManagerPage<ManagerProductRecord>>;
  } | null>(null);
  const [requestKey, setRequestKey] = useState(0);
  const [feedback, setFeedback] = useState<MutationFeedback>(null);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [editorProduct, setEditorProduct] =
    useState<ManagerProductRecord | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [stockProduct, setStockProduct] = useState<ManagerProductRecord | null>(
    null,
  );

  const queryKey = JSON.stringify({ page, filters, requestKey });
  const productState: ResourceState<ManagerPage<ManagerProductRecord>> =
    products?.queryKey === queryKey ? products.state : { status: "loading" };

  useEffect(() => {
    let cancelled = false;
    api
      .get<unknown>(buildManagerProductsUrl(page, PAGE_SIZE, filters), {
        cache: "no-store",
      })
      .then((response) => {
        const parsed = managerProductsPageSchema.parse(response);
        if (cancelled) return;
        if (parsed.totalPages > 0 && page > parsed.totalPages) {
          setPage(parsed.totalPages);
          return;
        }
        setProducts({
          queryKey,
          state: {
            status: "success",
            data: {
              items: parsed.products,
              total: parsed.total,
              page: parsed.page,
              totalPages: parsed.totalPages,
            },
          },
        });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setProducts({
            queryKey,
            state: {
              status: "error",
              message: getApiErrorMessage(error, "Unable to load products."),
            },
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [filters, page, queryKey]);

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validated = managerProductFiltersSchema.safeParse(filterDraft);
    if (!validated.success) {
      setFilterError(
        validated.error.issues[0]?.message ?? "Invalid product filters.",
      );
      return;
    }
    setFilterError(null);
    setFilters(validated.data);
    setPage(1);
  };

  const refresh = () => setRequestKey((value) => value + 1);

  const onProductSaved = (product: ManagerProductRecord) => {
    setIsEditorOpen(false);
    setEditorProduct(null);
    setFeedback({
      kind: "success",
      message: `Product ${product.name} saved successfully.`,
    });
    refresh();
  };

  const deleteProduct = async (product: ManagerProductRecord) => {
    if (!window.confirm(`Deactivate "${product.name}"?`)) return;
    setBusyProductId(product._id);
    setFeedback(null);
    try {
      const response = await api.del<unknown>(
        `/api/manager/products/${encodeURIComponent(product._id)}`,
      );
      const updated = managerProductRecordSchema.parse(response);
      setFeedback({
        kind: "success",
        message: `${updated.name} was deactivated.`,
      });
      refresh();
    } catch (error) {
      setFeedback({
        kind: "error",
        message: getApiErrorMessage(
          error,
          "Unable to deactivate this product.",
        ),
      });
    } finally {
      setBusyProductId(null);
    }
  };

  const openEditor = (product: ManagerProductRecord | null) => {
    setEditorProduct(product);
    setIsEditorOpen(true);
  };

  return (
    <section
      id="products"
      aria-labelledby="manager-products-heading"
      className="scroll-mt-24"
    >
      <Card className="overflow-hidden border-slate-200/80 shadow-sm">
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle
                id="manager-products-heading"
                className="font-display text-xl"
              >
                Store products
              </CardTitle>
              <CardDescription className="mt-1 text-panel-gray">
                Search and manage products from your server-authorized store.
                Store ownership is enforced by the API.
              </CardDescription>
            </div>
            <Button
              type="button"
              onClick={() => openEditor(null)}
              className="shrink-0 whitespace-nowrap bg-panel-forest text-white hover:bg-panel-deep"
              disabled={busyProductId !== null}
            >
              <Plus aria-hidden="true" />
              Add product
            </Button>
          </div>
          <form
            className="grid gap-3 rounded-xl border border-slate-100 bg-panel-canvas/70 p-4 sm:grid-cols-2 xl:grid-cols-4"
            onSubmit={applyFilters}
          >
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-panel-gray sm:col-span-2">
              Search products
              <Input
                className="gb-field bg-white"
                value={filterDraft.search}
                maxLength={200}
                placeholder="Search product names"
                onChange={(event) => {
                  const search = event.currentTarget.value;
                  setFilterDraft((current) => ({
                    ...current,
                    search,
                  }));
                }}
              />
            </label>
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-panel-gray">
              Product status
              <select
                className={`w-full ${SELECT_CLASS}`}
                value={filterDraft.isActive}
                onChange={(event) => {
                  const isActive = event.currentTarget
                    .value as ManagerProductFilters["isActive"];
                  setFilterDraft((current) => ({
                    ...current,
                    isActive,
                  }));
                }}
              >
                <option value="">All statuses</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-panel-gray">
              Unit
              <select
                className={`w-full ${SELECT_CLASS}`}
                value={filterDraft.unit}
                onChange={(event) => {
                  const unit = event.currentTarget
                    .value as ManagerProductFilters["unit"];
                  setFilterDraft((current) => ({
                    ...current,
                    unit,
                  }));
                }}
              >
                <option value="">All units</option>
                {PRODUCT_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-panel-gray">
              Min price
              <Input
                className="gb-field bg-white tabular-nums"
                type="number"
                min="0"
                step="0.01"
                value={filterDraft.minPrice}
                onChange={(event) => {
                  const minPrice = event.currentTarget.value;
                  setFilterDraft((current) => ({
                    ...current,
                    minPrice,
                  }));
                }}
              />
            </label>
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-panel-gray">
              Max price
              <Input
                className="gb-field bg-white tabular-nums"
                type="number"
                min="0"
                step="0.01"
                value={filterDraft.maxPrice}
                onChange={(event) => {
                  const maxPrice = event.currentTarget.value;
                  setFilterDraft((current) => ({
                    ...current,
                    maxPrice,
                  }));
                }}
              />
            </label>
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-panel-gray">
              Min stock
              <Input
                className="gb-field bg-white tabular-nums"
                type="number"
                min="0"
                step="1"
                value={filterDraft.minStock}
                onChange={(event) => {
                  const minStock = event.currentTarget.value;
                  setFilterDraft((current) => ({
                    ...current,
                    minStock,
                  }));
                }}
              />
            </label>
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-panel-gray">
              Max stock
              <Input
                className="gb-field bg-white tabular-nums"
                type="number"
                min="0"
                step="1"
                value={filterDraft.maxStock}
                onChange={(event) => {
                  const maxStock = event.currentTarget.value;
                  setFilterDraft((current) => ({
                    ...current,
                    maxStock,
                  }));
                }}
              />
            </label>
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-panel-gray">
              Featured
              <select
                className={`w-full ${SELECT_CLASS}`}
                value={filterDraft.isFeatured}
                onChange={(event) => {
                  const isFeatured = event.currentTarget
                    .value as ManagerProductFilters["isFeatured"];
                  setFilterDraft((current) => ({
                    ...current,
                    isFeatured,
                  }));
                }}
              >
                <option value="">All products</option>
                <option value="true">Featured</option>
                <option value="false">Not featured</option>
              </select>
            </label>
            <div className="flex flex-wrap items-end gap-2 sm:col-span-2 xl:col-span-4">
              <Button
                type="submit"
                className="bg-panel-forest text-white hover:bg-panel-deep"
              >
                <Search aria-hidden="true" />
                Apply filters
              </Button>
              <Button
                type="button"
                variant="outline"
                className="bg-white"
                onClick={() => {
                  setFilterDraft(EMPTY_MANAGER_PRODUCT_FILTERS);
                  setFilters(EMPTY_MANAGER_PRODUCT_FILTERS);
                  setFilterError(null);
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
              {filterError && (
                <p className="text-sm font-medium text-red-700" role="alert">
                  {filterError}
                </p>
              )}
            </div>
          </form>
        </CardHeader>
        <CardContent className="p-0">
          {productState.status === "loading" ? (
            <TableLoading columns={5} />
          ) : productState.status === "error" ? (
            <div className="p-4">
              <ErrorState message={productState.message} onRetry={refresh} />
            </div>
          ) : productState.data.items.length === 0 ? (
            <EmptyState message="No products match these filters." />
          ) : (
            <>
              <div
                className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-panel-forest"
                role="region"
                aria-label="Paginated store product list"
                tabIndex={0}
              >
                <table className="w-full min-w-[60rem] text-left text-sm">
                  <caption className="sr-only">
                    Store products, stock and product management actions
                  </caption>
                  <thead className="border-y border-slate-100 bg-panel-canvas/90 text-[11px] uppercase tracking-wider text-panel-gray">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-semibold">
                        Product
                      </th>
                      <th scope="col" className="px-5 py-3 text-right font-semibold">
                        Price
                      </th>
                      <th scope="col" className="px-5 py-3 font-semibold">
                        Stock
                      </th>
                      <th scope="col" className="px-5 py-3 font-semibold">
                        Status
                      </th>
                      <th
                        scope="col"
                        className="px-5 py-3 text-right font-semibold"
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {productState.data.items.map((product) => (
                      <tr
                        key={product._id}
                        className="bg-white transition-colors hover:bg-panel-canvas/55"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900">
                            {product.name}
                          </p>
                          <p className="mt-0.5 text-xs text-panel-gray">
                            {product.unit} · {product.images.length} image
                            {product.images.length === 1 ? "" : "s"}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-right tabular-nums">
                          <span className="font-semibold text-slate-950">
                            {formatCurrency(
                              product.discountPrice ?? product.price,
                            )}
                          </span>
                          {product.discountPrice !== undefined && (
                            <span className="ml-2 text-xs text-panel-gray line-through">
                              {formatCurrency(product.price)}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 tabular-nums">
                          <Badge
                            variant="outline"
                            className={`rounded-md px-2.5 py-0.5 text-xs font-medium ${
                              product.stock === 0
                                ? "border-red-200 bg-red-50 text-red-800"
                                : product.stock < 10
                                  ? "border-amber-200 bg-amber-50 text-amber-900"
                                  : "border-panel-fresh/30 bg-panel-fresh/10 text-panel-forest"
                            }`}
                          >
                            {product.stock === 0
                              ? "Out of stock"
                              : product.stock < 10
                                ? `Low · ${formatNumber(product.stock)}`
                                : formatNumber(product.stock)}
                          </Badge>
                        </td>
                        <td className="px-5 py-4">
                          <Badge
                            variant="outline"
                            className={`rounded-md px-2.5 py-0.5 text-xs font-medium ${
                              product.isActive
                                ? "border-panel-fresh/30 bg-panel-fresh/10 text-panel-forest"
                                : "border-slate-200 bg-slate-50 text-slate-600"
                            }`}
                          >
                            {product.isActive ? "Active" : "Inactive"}
                          </Badge>
                          {product.isFeatured && (
                            <Badge
                              className="ml-1.5 rounded-md border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900"
                              variant="outline"
                            >
                              Featured
                            </Badge>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="whitespace-nowrap"
                              onClick={() => setStockProduct(product)}
                              disabled={busyProductId !== null}
                              aria-label={`Adjust stock for ${product.name}`}
                            >
                              <Package aria-hidden="true" />
                              Stock
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="whitespace-nowrap"
                              onClick={() => openEditor(product)}
                              disabled={busyProductId !== null}
                              aria-label={`Edit ${product.name}`}
                            >
                              <Pencil aria-hidden="true" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="whitespace-nowrap hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                              onClick={() => void deleteProduct(product)}
                              disabled={
                                busyProductId !== null || !product.isActive
                              }
                              aria-label={`Deactivate ${product.name}`}
                            >
                              <Trash2 aria-hidden="true" />
                              {busyProductId === product._id
                                ? "Saving..."
                                : "Deactivate"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ServerPagination
                data={productState.data}
                onPageChange={setPage}
              />
            </>
          )}
          <Feedback feedback={feedback} />
        </CardContent>
      </Card>
      {isEditorOpen && (
        <ProductEditor
          key={editorProduct?._id ?? "new-product"}
          product={editorProduct}
          onClose={() => setIsEditorOpen(false)}
          onSaved={onProductSaved}
        />
      )}
      <StockAdjustmentDialog
        product={stockProduct}
        onClose={() => setStockProduct(null)}
        onAdjusted={() => {
          setStockProduct(null);
          setFeedback({
            kind: "success",
            message: "Stock adjusted successfully.",
          });
          refresh();
        }}
      />
    </section>
  );
}

function PaymentStatus({ order }: { order: ManagerOrderRecord }) {
  const tone =
    order.paymentStatus === "paid"
      ? "border-panel-fresh/30 bg-panel-fresh/10 text-panel-forest"
      : order.paymentStatus === "failed"
        ? "border-red-200 bg-red-50 text-red-800"
        : order.paymentStatus === "pending"
          ? "border-amber-200 bg-amber-50 text-amber-900"
          : "border-slate-200 bg-slate-50 text-slate-700";

  return (
    <div className="flex flex-col items-start gap-1">
      <Badge
        variant="outline"
        className={`rounded-md px-2.5 py-0.5 text-xs font-medium ${tone}`}
      >
        {PAYMENT_STATUS_LABELS[order.paymentStatus]}
      </Badge>
      <span className="text-xs text-panel-gray">
        {PAYMENT_PROVIDER_LABELS[order.paymentProvider]}
      </span>
    </div>
  );
}

function DeliveryProgress({
  status,
  expanded = false,
}: {
  status: ManagerOrderStatus;
  expanded?: boolean;
}) {
  if (status === "cancelled") {
    return (
      <p className="text-sm font-medium text-red-700" role="status">
        Order cancelled
      </p>
    );
  }
  const activeIndex = managerOrderProgress(status);
  return (
    <ol
      className={`flex items-start ${expanded ? "gap-2 sm:gap-3" : "gap-1"}`}
      aria-label={`Delivery progress: ${ORDER_STATUS_LABELS[status]}`}
    >
      {MANAGER_ORDER_FLOW.map((step, index) => {
        const complete = index <= activeIndex;
        return (
          <li
            key={step}
            className={`flex min-w-0 items-center ${expanded ? "flex-1 flex-col gap-1.5 text-center" : ""}`}
            aria-current={index === activeIndex ? "step" : undefined}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold transition-colors ${
                complete
                  ? "bg-panel-forest text-white shadow-sm"
                  : "border border-slate-300 bg-white text-panel-gray"
              }`}
              title={ORDER_STATUS_LABELS[step]}
            >
              {index + 1}
            </span>
            {expanded && (
              <span className="text-[10px] leading-tight text-panel-gray sm:text-xs">
                {ORDER_STATUS_LABELS[step]}
              </span>
            )}
            {!expanded && index < MANAGER_ORDER_FLOW.length - 1 && (
              <span
                className={`mx-0.5 h-0.5 w-3 rounded-full sm:w-5 ${
                  index < activeIndex ? "bg-panel-fresh" : "bg-slate-200"
                }`}
                aria-hidden="true"
              />
            )}
            <span className="sr-only">
              {ORDER_STATUS_LABELS[step]}
              {index === activeIndex ? ", current step" : ""}
              {index < activeIndex ? ", completed" : ""}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function OrderDetailsDialog({
  orderId,
  onClose,
}: {
  orderId: string;
  onClose: () => void;
}) {
  const [state, setState] = useState<ResourceState<ManagerOrderRecord>>({
    status: "loading",
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api
      .get<unknown>(`/api/manager/orders/${encodeURIComponent(orderId)}`, {
        cache: "no-store",
      })
      .then((response) => {
        const parsed = managerOrderRecordSchema.parse(response);
        if (!cancelled) setState({ status: "success", data: parsed });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            status: "error",
            message: getApiErrorMessage(error, "Unable to load order details."),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, orderId]);

  const order = state.status === "success" ? state.data : null;
  const address = order?.address ?? {};
  const addressLines = [
    [
      "Name",
      [address.firstName, address.lastName]
        .filter((value) => typeof value === "string")
        .join(" "),
    ],
    ["Street", address.street],
    ["City", address.city],
    [
      "Region",
      [address.state, address.zipCode]
        .filter((value) => typeof value === "string")
        .join(" "),
    ],
    ["Country", address.country],
    ["Phone", address.phone],
  ].filter(
    (entry): entry is [string, string] =>
      typeof entry[1] === "string" && entry[1].length > 0,
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border-slate-200/90 sm:max-w-2xl">
        <DialogHeader className="border-b border-slate-100 pb-4">
          <DialogTitle className="font-display text-xl text-slate-950">
            Order details
          </DialogTitle>
          <DialogDescription className="text-panel-gray">
            Order and delivery information returned for your store by the
            authorized manager API.
          </DialogDescription>
        </DialogHeader>
        {state.status === "loading" ? (
          <div className="space-y-3 py-3" role="status">
            <span className="sr-only">Loading order details...</span>
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-6 w-full rounded-md" />
            ))}
          </div>
        ) : state.status === "error" ? (
          <ErrorState
            message={state.message}
            onRetry={() => {
              setState({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          />
        ) : order ? (
          <div className="space-y-5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-panel-canvas/60 p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-panel-gray">
                  Order ID
                </p>
                <p className="mt-0.5 break-all font-mono text-sm font-semibold text-slate-900">
                  {order._id}
                </p>
              </div>
              <PaymentStatus order={order} />
            </div>
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-panel-gray">
                Delivery progress
              </h3>
              <DeliveryProgress status={order.status} expanded />
            </div>
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-panel-gray">
                Items
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                <table className="w-full min-w-[28rem] text-left text-sm">
                  <thead className="border-b border-slate-100 bg-panel-canvas/90 text-[11px] uppercase tracking-wider text-panel-gray">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 font-semibold">
                        Product
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        Qty
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {order.items.map((item, index) => (
                      <tr key={`${item.productId}-${index}`}>
                        <td className="px-3 py-2">
                          <span className="font-medium">{item.name}</span>
                          <span className="block text-xs text-slate-500">
                            {formatCurrency(item.price)} each
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatNumber(item.quantity)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatCurrency(item.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Subtotal</dt>
                  <dd>{formatCurrency(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Tax</dt>
                  <dd>{formatCurrency(order.tax)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Shipping</dt>
                  <dd>{formatCurrency(order.shippingFee)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Discount</dt>
                  <dd>{formatCurrency(order.discount)}</dd>
                </div>
                <div className="flex justify-between gap-3 border-t pt-2 font-semibold">
                  <dt>Total</dt>
                  <dd>{formatCurrency(order.total)}</dd>
                </div>
              </dl>
              <div>
                <h3 className="mb-1 text-sm font-semibold text-slate-800">
                  Delivery address
                </h3>
                {addressLines.length ? (
                  <dl className="space-y-1 text-sm">
                    {addressLines.map(([label, value]) => (
                      <div key={label} className="flex flex-wrap gap-x-2">
                        <dt className="text-slate-500">{label}:</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="text-sm text-slate-500">
                    Address details are unavailable.
                  </p>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Placed {formatDate(order.createdAt)} · Updated{" "}
              {formatDate(order.updatedAt)}
            </p>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function OrderActions({
  order,
  busy,
  disabled,
  onChange,
}: {
  order: ManagerOrderRecord;
  busy: boolean;
  disabled: boolean;
  onChange: (order: ManagerOrderRecord, status: ManagerOrderStatus) => void;
}) {
  const actions = availableManagerOrderActions(order);
  if (actions.length === 0) {
    return (
      <span className="text-xs text-slate-500">
        {managerOrderActionUnavailableMessage(order) ?? "No actions available"}
      </span>
    );
  }
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {actions.map((status) => (
        <Button
          key={status}
          type="button"
          size="sm"
          variant={status === "cancelled" ? "destructive" : "outline"}
          disabled={disabled}
          onClick={() => onChange(order, status)}
          aria-label={`${status === "cancelled" ? "Cancel" : "Set status"} order ${order._id} ${status === "cancelled" ? "" : `to ${ORDER_STATUS_LABELS[status]}`}`}
        >
          {busy
            ? "Updating..."
            : status === "cancelled"
              ? "Cancel"
              : ORDER_STATUS_LABELS[status]}
        </Button>
      ))}
    </div>
  );
}

export function OrdersPanel() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<ManagerOrderFilters>(
    EMPTY_MANAGER_ORDER_FILTERS,
  );
  const [filterDraft, setFilterDraft] = useState<ManagerOrderFilters>(
    EMPTY_MANAGER_ORDER_FILTERS,
  );
  const [filterError, setFilterError] = useState<string | null>(null);
  const [orders, setOrders] = useState<{
    queryKey: string;
    state: ResourceState<ManagerPage<ManagerOrderRecord>>;
  } | null>(null);
  const [requestKey, setRequestKey] = useState(0);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<MutationFeedback>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const queryKey = JSON.stringify({ page, filters, requestKey });
  const orderState: ResourceState<ManagerPage<ManagerOrderRecord>> =
    orders?.queryKey === queryKey ? orders.state : { status: "loading" };

  useEffect(() => {
    let cancelled = false;
    api
      .get<unknown>(buildManagerOrdersUrl(page, PAGE_SIZE, filters), {
        cache: "no-store",
      })
      .then((response) => {
        const parsed = managerOrdersPageSchema.parse(response);
        if (cancelled) return;
        if (parsed.totalPages > 0 && page > parsed.totalPages) {
          setPage(parsed.totalPages);
          return;
        }
        setOrders({
          queryKey,
          state: {
            status: "success",
            data: {
              items: parsed.orders,
              total: parsed.total,
              page: parsed.page,
              totalPages: parsed.totalPages,
            },
          },
        });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setOrders({
            queryKey,
            state: {
              status: "error",
              message: getApiErrorMessage(error, "Unable to load orders."),
            },
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [filters, page, queryKey]);

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = managerOrderFiltersSchema.safeParse(filterDraft);
    if (!result.success) {
      setFilterError(
        result.error.issues[0]?.message ?? "Invalid order filters.",
      );
      return;
    }
    setFilterError(null);
    setFilters(result.data);
    setPage(1);
  };

  const updateStatus = async (
    order: ManagerOrderRecord,
    status: ManagerOrderStatus,
  ) => {
    if (busyOrderId !== null) return;
    if (
      status === "cancelled" &&
      !window.confirm(`Cancel order ${order._id}? This will restore its stock.`)
    ) {
      return;
    }
    setBusyOrderId(order._id);
    setFeedback(null);
    try {
      const response = await api.patch<unknown, { status: ManagerOrderStatus }>(
        `/api/manager/orders/${encodeURIComponent(order._id)}/status`,
        { status },
      );
      const updated = managerOrderRecordSchema.parse(response);
      setFeedback({
        kind: "success",
        message: `Order ${updated._id} is now ${ORDER_STATUS_LABELS[updated.status].toLowerCase()}.`,
      });
      setRequestKey((value) => value + 1);
    } catch (error) {
      setFeedback({
        kind: "error",
        message: getApiErrorMessage(error, "Unable to update order status."),
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <section
      id="orders"
      aria-labelledby="manager-orders-heading"
      className="scroll-mt-24"
    >
      <Card className="overflow-hidden border-slate-200/80 shadow-sm">
        <CardHeader className="space-y-4">
          <div>
            <CardTitle
              id="manager-orders-heading"
              className="font-display text-xl"
            >
              Store orders
            </CardTitle>
            <CardDescription className="mt-1 text-panel-gray">
              Orders are scoped to your assigned store on the server. Delivery
              steps, payment state, and eligible actions are shown below.
            </CardDescription>
          </div>
          <form
            className="grid gap-3 rounded-xl border border-slate-100 bg-panel-canvas/70 p-4 sm:grid-cols-2 xl:grid-cols-4"
            onSubmit={applyFilters}
          >
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-panel-gray">
              Order ID
              <Input
                className="gb-field bg-white"
                value={filterDraft.orderId}
                maxLength={24}
                placeholder="24-character ID"
                onChange={(event) => {
                  const orderId = event.currentTarget.value;
                  setFilterDraft((current) => ({
                    ...current,
                    orderId,
                  }));
                }}
              />
            </label>
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-panel-gray">
              Order status
              <select
                className={`w-full ${SELECT_CLASS}`}
                value={filterDraft.status}
                onChange={(event) => {
                  const status = event.currentTarget
                    .value as ManagerOrderFilters["status"];
                  setFilterDraft((current) => ({
                    ...current,
                    status,
                  }));
                }}
              >
                <option value="">All statuses</option>
                {Object.entries(ORDER_STATUS_LABELS).map(([status, label]) => (
                  <option key={status} value={status}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-panel-gray">
              Payment status
              <select
                className={`w-full ${SELECT_CLASS}`}
                value={filterDraft.paymentStatus}
                onChange={(event) => {
                  const paymentStatus = event.currentTarget
                    .value as ManagerOrderFilters["paymentStatus"];
                  setFilterDraft((current) => ({
                    ...current,
                    paymentStatus,
                  }));
                }}
              >
                <option value="">All payment states</option>
                {Object.entries(PAYMENT_STATUS_LABELS).map(
                  ([status, label]) => (
                    <option key={status} value={status}>
                      {label}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-panel-gray">
              Payment provider
              <select
                className={`w-full ${SELECT_CLASS}`}
                value={filterDraft.paymentProvider}
                onChange={(event) => {
                  const paymentProvider = event.currentTarget
                    .value as ManagerOrderFilters["paymentProvider"];
                  setFilterDraft((current) => ({
                    ...current,
                    paymentProvider,
                  }));
                }}
              >
                <option value="">All providers</option>
                {Object.entries(PAYMENT_PROVIDER_LABELS).map(
                  ([provider, label]) => (
                    <option key={provider} value={provider}>
                      {label}
                    </option>
                  ),
                )}
              </select>
            </label>
            <div className="flex flex-wrap items-end gap-2 sm:col-span-2 xl:col-span-4">
              <Button
                type="submit"
                className="bg-panel-forest text-white hover:bg-panel-deep"
              >
                <Search aria-hidden="true" />
                Apply filters
              </Button>
              <Button
                type="button"
                variant="outline"
                className="bg-white"
                onClick={() => {
                  setFilterDraft(EMPTY_MANAGER_ORDER_FILTERS);
                  setFilters(EMPTY_MANAGER_ORDER_FILTERS);
                  setFilterError(null);
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
              {filterError && (
                <p className="text-sm font-medium text-red-700" role="alert">
                  {filterError}
                </p>
              )}
            </div>
          </form>
        </CardHeader>
        <CardContent className="p-0">
          {orderState.status === "loading" ? (
            <TableLoading columns={5} />
          ) : orderState.status === "error" ? (
            <div className="p-4">
              <ErrorState
                message={orderState.message}
                onRetry={() => setRequestKey((value) => value + 1)}
              />
            </div>
          ) : orderState.data.items.length === 0 ? (
            <EmptyState message="No orders match these filters." />
          ) : (
            <>
              <div
                className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-panel-forest"
                role="region"
                aria-label="Paginated store order list"
                tabIndex={0}
              >
                <table className="w-full min-w-[76rem] text-left text-sm">
                  <caption className="sr-only">
                    Store order status, payment information and delivery actions
                  </caption>
                  <thead className="border-y border-slate-100 bg-panel-canvas/90 text-[11px] uppercase tracking-wider text-panel-gray">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-semibold">
                        Order
                      </th>
                      <th scope="col" className="px-5 py-3 font-semibold">
                        Progress
                      </th>
                      <th scope="col" className="px-5 py-3 font-semibold">
                        Payment
                      </th>
                      <th scope="col" className="px-5 py-3 text-right font-semibold">
                        Total
                      </th>
                      <th
                        scope="col"
                        className="px-5 py-3 text-right font-semibold"
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orderState.data.items.map((order) => {
                      const actions = availableManagerOrderActions(order);
                      return (
                        <tr
                          key={order._id}
                          className="bg-white align-top transition-colors hover:bg-panel-canvas/55"
                        >
                          <td className="px-5 py-4">
                            <p className="font-mono text-xs font-semibold text-slate-900">
                              {order._id}
                            </p>
                            <p className="mt-1 text-xs tabular-nums text-panel-gray">
                              {formatDate(order.createdAt)}
                            </p>
                            <p className="mt-1 text-xs text-panel-gray">
                              {order.items.length} line item
                              {order.items.length === 1 ? "" : "s"}
                            </p>
                          </td>
                          <td className="min-w-[14rem] px-5 py-4">
                            <Badge
                              variant="outline"
                              className={`rounded-md px-2.5 py-0.5 text-xs font-medium ${
                                order.status === "cancelled"
                                  ? "border-red-200 bg-red-50 text-red-800"
                                  : order.status === "delivered"
                                    ? "border-panel-fresh/30 bg-panel-fresh/10 text-panel-forest"
                                    : "border-slate-200 bg-slate-50 text-slate-700"
                              }`}
                            >
                              {ORDER_STATUS_LABELS[order.status]}
                            </Badge>
                            <div className="mt-2.5">
                              <DeliveryProgress status={order.status} />
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <PaymentStatus order={order} />
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-right font-semibold tabular-nums text-slate-950">
                            {formatCurrency(order.total)}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex min-w-[18rem] flex-col items-end gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="whitespace-nowrap hover:border-panel-forest/40 hover:text-panel-forest"
                                onClick={() => setSelectedOrderId(order._id)}
                                aria-label={`View details for order ${order._id}`}
                              >
                                <Eye aria-hidden="true" />
                                Details
                              </Button>
                              {actions.length > 0 && (
                                <OrderActions
                                  order={order}
                                  busy={busyOrderId === order._id}
                                  disabled={busyOrderId !== null}
                                  onChange={(selected, status) =>
                                    void updateStatus(selected, status)
                                  }
                                />
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <ServerPagination data={orderState.data} onPageChange={setPage} />
            </>
          )}
          <Feedback feedback={feedback} />
        </CardContent>
      </Card>
      {selectedOrderId && (
        <OrderDetailsDialog
          key={selectedOrderId}
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
        />
      )}
    </section>
  );
}

export function ManagerManagement() {
  return (
    <div className="space-y-8">
      <ProductsPanel />
      <OrdersPanel />
    </div>
  );
}
