import { z } from "zod";
import { isHttpImageUrl } from "./image-url.ts";

export const PRODUCT_UNITS = [
  "kg",
  "gram",
  "litre",
  "piece",
  "dozen",
  "pack",
] as const;

export type ProductUnit = (typeof PRODUCT_UNITS)[number];

export interface ManagedProduct {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  comparePrice?: number;
  discountPrice?: number;
  stock: number;
  sku?: string;
  unit: ProductUnit;
  categoryId?: string;
  storeId: string;
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
  weight?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ManagedProductsResponse {
  products: ManagedProduct[];
  total: number;
  page: number;
  totalPages: number;
}

export interface CategoryOption {
  _id: string;
  name: string;
  slug: string;
  storeId: string;
  isActive: boolean;
}

export interface StoreOption {
  _id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

export function isValidMoney(value: number): boolean {
  if (!Number.isFinite(value) || value < 0) return false;
  const cents = value * 100;
  const roundedCents = Math.round(cents);
  return (
    Number.isSafeInteger(roundedCents) && Math.abs(cents - roundedCents) < 1e-8
  );
}

export function slugifyProductName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function parseImageUrlsText(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export interface ProductFormValues {
  name: string;
  description: string;
  categoryId: string;
  fixedCategorySlug: string;
  fixedSubcategorySlug: string;
  price: string;
  discountPrice: string;
  stock: string;
  unit: ProductUnit;
  imageUrlsText: string;
  isActive: boolean;
  isFeatured: boolean;
}

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  name: "",
  description: "",
  categoryId: "",
  fixedCategorySlug: "",
  fixedSubcategorySlug: "",
  price: "",
  discountPrice: "",
  stock: "0",
  unit: "piece",
  imageUrlsText: "",
  isActive: true,
  isFeatured: false,
};

export const productFormSchema = z
  .object({
    name: z.string().trim().min(1, "Product name is required").max(160),
    description: z.string().trim().max(2000),
    categoryId: z.string().trim(),
    fixedCategorySlug: z.string().trim().min(1, "Please select a fixed category"),
    fixedSubcategorySlug: z.string().trim().min(1, "Please select a subcategory"),
    price: z
      .string()
      .trim()
      .min(1, "Price is required")
      .transform((val) => Number(val))
      .refine(
        isValidMoney,
        "Price must be non-negative with at most 2 decimals",
      ),
    discountPrice: z
      .string()
      .trim()
      .transform((val) => (val.length === 0 ? undefined : Number(val)))
      .refine(
        (val) => val === undefined || isValidMoney(val),
        "Discount price must be non-negative with at most 2 decimals",
      ),
    stock: z
      .string()
      .trim()
      .min(1, "Stock is required")
      .transform((val) => Number(val))
      .refine(
        (val) => Number.isSafeInteger(val) && val >= 0,
        "Stock must be a non-negative whole number",
      ),
    unit: z.enum(PRODUCT_UNITS, {
      error: "Please select a valid unit",
    }),
    imageUrlsText: z.string(),
    isActive: z.boolean(),
    isFeatured: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.discountPrice !== undefined && data.discountPrice > data.price) {
      ctx.addIssue({
        code: "custom",
        path: ["discountPrice"],
        message: "Discount price must not exceed price",
      });
    }

    const urls = parseImageUrlsText(data.imageUrlsText);
    if (urls.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["imageUrlsText"],
        message: "At least one product image URL is required.",
      });
    } else if (urls.length > 5) {
      ctx.addIssue({
        code: "custom",
        path: ["imageUrlsText"],
        message: "A product can have at most 5 images.",
      });
    }
    for (const url of urls) {
      if (!isHttpImageUrl(url)) {
        ctx.addIssue({
          code: "custom",
          path: ["imageUrlsText"],
          message: `Invalid image URL "${url}". Only http:// and https:// URLs are allowed.`,
        });
        break;
      }
    }
  });

export interface ProductMutationPayload {
  name: string;
  slug: string;
  description?: string;
  categoryId?: string;
  fixedCategorySlug: string;
  fixedSubcategorySlug: string;
  price: number;
  discountPrice?: number;
  stock: number;
  unit: ProductUnit;
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
}
