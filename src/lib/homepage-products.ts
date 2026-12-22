export interface HomepageProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  discountPrice?: number;
  stock: number;
  images?: string[];
  isFeatured: boolean;
  unit?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseProduct(value: unknown): HomepageProduct | null {
  if (!isRecord(value)) return null;

  const id =
    typeof value.id === "string"
      ? value.id
      : typeof value._id === "string"
        ? value._id
        : null;
  if (
    !id ||
    typeof value.name !== "string" ||
    typeof value.slug !== "string" ||
    typeof value.price !== "number" ||
    !Number.isFinite(value.price) ||
    typeof value.stock !== "number" ||
    !Number.isSafeInteger(value.stock) ||
    typeof value.isFeatured !== "boolean"
  ) {
    return null;
  }

  for (const key of ["comparePrice", "discountPrice"] as const) {
    const price = value[key];
    if (price !== undefined && (typeof price !== "number" || !Number.isFinite(price))) {
      return null;
    }
  }

  if (value.unit !== undefined && typeof value.unit !== "string") {
    return null;
  }

  let images: string[] | undefined;
  if (value.images !== undefined) {
    if (!Array.isArray(value.images)) return null;
    images = value.images.filter((image): image is string => typeof image === "string");
    if (images.length !== value.images.length) return null;
  }

  return {
    id,
    name: value.name,
    slug: value.slug,
    price: value.price,
    ...(typeof value.comparePrice === "number" ? { comparePrice: value.comparePrice } : {}),
    ...(typeof value.discountPrice === "number"
      ? { discountPrice: value.discountPrice }
      : {}),
    stock: value.stock,
    ...(images ? { images } : {}),
    isFeatured: value.isFeatured,
    ...(typeof value.unit === "string" ? { unit: value.unit } : {}),
  };
}

export function parseHomepageProducts(body: unknown): HomepageProduct[] | null {
  const payload = isRecord(body) && "data" in body ? body.data : body;
  const products = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload.products)
      ? payload.products
      : null;
  if (!products) return null;

  const parsed: HomepageProduct[] = [];
  for (const product of products) {
    const parsedProduct = parseProduct(product);
    if (!parsedProduct) return null;
    parsed.push(parsedProduct);
  }
  return parsed;
}
