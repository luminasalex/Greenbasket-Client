"use client";

import { BannerManagement } from "../banner-management";
import { AdminPageHeader } from "../admin-shared";

export default function AdminBannersPage() {
  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Platform administration"
        title="Homepage banners"
        description="Create, update, reorder, and control promotional hero slides displayed on the GreenBasket storefront."
      />

      <BannerManagement />
    </div>
  );
}
