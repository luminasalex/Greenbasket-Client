"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  ClipboardList,
  Package,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { formatCurrency } from "@/lib/cart-checkout";
import {
  ErrorPanel,
  LoadingDashboard,
  StorePageHeader,
  SummaryCard,
  formatNumber,
  useManagerStats,
} from "./store-shared";

interface StoreSectionCard {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  group: string;
}

const STORE_SECTIONS: StoreSectionCard[] = [
  {
    title: "Inventory Management",
    description:
      "Review store-scoped stock totals, low-stock indicators, and order status counts.",
    href: "/dashboard/store/inventory",
    icon: Boxes,
    group: "Workspace",
  },
  {
    title: "Reports & Analytics",
    description:
      "Track daily store revenue and order volume across the last 30 days.",
    href: "/dashboard/store/analytics",
    icon: BarChart3,
    group: "Workspace",
  },
  {
    title: "Product Management",
    description:
      "Add, edit, filter, and manage stock levels for products assigned to your store.",
    href: "/dashboard/store/products",
    icon: Package,
    group: "Operations",
  },
  {
    title: "Order Management",
    description:
      "Process customer orders and advance delivery statuses for your active store.",
    href: "/dashboard/store/orders",
    icon: ClipboardList,
    group: "Operations",
  },
  {
    title: "My Profile",
    description:
      "View and update your personal account profile and contact information.",
    href: "/account/profile",
    icon: UserRound,
    group: "Account",
  },
];

export default function StoreDashboardPage() {
  const dashboard = useManagerStats();

  if (dashboard.status === "loading") {
    return <LoadingDashboard />;
  }

  if (dashboard.status === "error") {
    return <ErrorPanel message={dashboard.message} />;
  }

  const { data } = dashboard;

  return (
    <div className="space-y-8">
      <StorePageHeader
        title={data.storeName}
        description="Key store metrics with quick access to each dedicated management page."
      />

      <section aria-label="Store overview">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-panel-forest/10 text-panel-forest">
            <Boxes className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Store overview
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Products"
            value={formatNumber(data.products.total)}
            detail={`${formatNumber(data.products.active)} active · ${formatNumber(data.products.inactive)} inactive`}
            icon={Package}
          />
          <SummaryCard
            label="Low stock"
            value={formatNumber(data.products.lowStock)}
            detail="Products with stock below 10 units"
            icon={Boxes}
            highlight
          />
          <SummaryCard
            label="Orders"
            value={formatNumber(data.orders.total)}
            detail={`${formatNumber(data.orders.byStatus.processing)} processing`}
            icon={ClipboardList}
          />
          <SummaryCard
            label="Gross revenue"
            value={formatCurrency(data.orders.grossRevenue)}
            detail={`${formatCurrency(data.orders.paidRevenue)} paid revenue`}
            icon={BarChart3}
          />
        </div>
      </section>

      <section aria-labelledby="store-sections-heading">
        <div className="mb-4">
          <h2
            id="store-sections-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Store workspace sections
          </h2>
          <p className="mt-1 text-sm text-panel-gray">
            Open any section below to work on its dedicated page.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {STORE_SECTIONS.map(({ title, description, href, icon: Icon, group }) => (
            <Link
              key={href}
              href={href}
              className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-panel-fresh/40 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-panel-forest"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-panel-forest/8 text-panel-forest ring-1 ring-panel-forest/15 transition-colors group-hover:bg-panel-forest group-hover:text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-panel-gray">
                    {group}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-slate-950 transition-colors group-hover:text-panel-forest">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-panel-gray">
                  {description}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-panel-forest">
                Open page
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
