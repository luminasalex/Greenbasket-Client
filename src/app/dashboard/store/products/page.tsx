"use client";

import { ProductsPanel } from "../manager-management";
import { StorePageHeader } from "../store-shared";

export default function StoreProductsPage() {
  return (
    <div className="space-y-8">
      <StorePageHeader
        title="Product management"
        description="Browse, filter, add, edit, and adjust stock for products belonging to your store."
      />

      <ProductsPanel />
    </div>
  );
}
