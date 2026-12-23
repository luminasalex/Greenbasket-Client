export interface ProductPricing {
  price: number;
  comparePrice?: number;
  discountPrice?: number;
}

export function getProductCardPrices(product: ProductPricing): {
  current: number;
  regular?: number;
} {
  const discount =
    typeof product.discountPrice === "number" &&
    Number.isFinite(product.discountPrice)
      ? product.discountPrice
      : undefined;
  const compare =
    typeof product.comparePrice === "number" &&
    Number.isFinite(product.comparePrice)
      ? product.comparePrice
      : undefined;

  if (discount !== undefined) {
    const regular =
      compare !== undefined && compare > discount
        ? compare
        : product.price > discount
          ? product.price
          : undefined;
    return regular !== undefined
      ? { current: discount, regular }
      : { current: discount };
  }

  return compare !== undefined && compare > product.price
    ? { current: product.price, regular: compare }
    : { current: product.price };
}
