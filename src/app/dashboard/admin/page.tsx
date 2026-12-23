"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  CreditCard,
  Image as ImageIcon,
  Package,
  ShieldCheck,
  ShoppingCart,
  Store,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatCurrency, getApiErrorMessage } from "@/lib/cart-checkout";
import type { PlatformStats } from "@/lib/admin-dashboard";
import {
  AdminPageHeader,
  LoadingCards,
  ResourceError,
  StatCard,
  formatNumber,
  type ResourceState,
} from "./admin-shared";

interface SectionCard {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  group: string;
}

const ADMIN_SECTIONS: SectionCard[] = [
  {
    title: "Reports & Analytics",
    description:
      "Inspect store, product, order, and revenue aggregate charts across the platform.",
    href: "/dashboard/admin/analytics",
    icon: BarChart3,
    group: "Workspace",
  },
  {
    title: "Homepage Banners",
    description:
      "Create, schedule, reorder, and toggle promotional hero banners for the storefront.",
    href: "/dashboard/admin/banners",
    icon: ImageIcon,
    group: "Workspace",
  },
  {
    title: "Users & Managers",
    description:
      "Browse accounts, filter by role or status, and review aggregate profile totals.",
    href: "/dashboard/admin/users",
    icon: Users,
    group: "Management",
  },
  {
    title: "Manager Approvals",
    description:
      "Review pending store manager applications and approve or reject access.",
    href: "/dashboard/admin/approvals",
    icon: ShieldCheck,
    group: "Management",
  },
  {
    title: "Product Management",
    description:
      "Create, edit, filter, and moderate products across all GreenBasket stores.",
    href: "/dashboard/products",
    icon: Package,
    group: "Management",
  },
  {
    title: "Transaction & Payment",
    description:
      "Monitor payment transactions, status/provider summaries, and detailed records.",
    href: "/dashboard/admin/transactions",
    icon: CreditCard,
    group: "Management",
  },
  {
    title: "Admin Profile",
    description:
      "View your verified administrator ID, role, account state, and approval status.",
    href: "/dashboard/admin/profile",
    icon: Store,
    group: "Account",
  },
  {
    title: "My Profile",
    description:
      "Update your personal account profile, contact details, and saved preferences.",
    href: "/account/profile",
    icon: UserRound,
    group: "Account",
  },
];

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<ResourceState<PlatformStats>>({
    status: "loading",
  });

  useEffect(() => {
    let cancelled = false;

    api
      .get<PlatformStats>("/api/dashboard/admin/stats", { cache: "no-store" })
      .then((data) => {
        if (!cancelled) setStats({ status: "success", data });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setStats({
            status: "error",
            message: getApiErrorMessage(
              error,
              "Unable to load platform statistics.",
            ),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Platform administration"
        title="Overview dashboard"
        description="High-level operational KPIs with quick access to each dedicated management page."
      />

      <section aria-labelledby="platform-statistics-heading">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-panel-forest/10 text-panel-forest">
            <Boxes className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2
            id="platform-statistics-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Platform statistics
          </h2>
        </div>
        {stats.status === "loading" ? (
          <LoadingCards />
        ) : stats.status === "error" ? (
          <ResourceError message={stats.message} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Stores"
              value={formatNumber(stats.data.stores.total)}
              detail={`${formatNumber(stats.data.stores.active)} active · ${formatNumber(stats.data.stores.inactive)} inactive`}
              icon={Store}
            />
            <StatCard
              label="Products"
              value={formatNumber(stats.data.products.total)}
              detail={`${formatNumber(stats.data.products.active)} active · ${formatNumber(stats.data.products.outOfStock)} out of stock`}
              icon={Package}
            />
            <StatCard
              label="Orders"
              value={formatNumber(stats.data.orders.total)}
              detail={`${formatCurrency(stats.data.orders.paidRevenue)} paid revenue`}
              icon={ShoppingCart}
            />
            <StatCard
              label="Gross order revenue"
              value={formatCurrency(stats.data.orders.grossRevenue)}
              detail={`${formatCurrency(stats.data.orders.paidRevenue)} paid`}
              icon={CreditCard}
            />
          </div>
        )}
      </section>

      <section aria-labelledby="admin-sections-heading">
        <div className="mb-4">
          <h2
            id="admin-sections-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Admin workspace sections
          </h2>
          <p className="mt-1 text-sm text-panel-gray">
            Open any section below to work on its dedicated page.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {ADMIN_SECTIONS.map(({ title, description, href, icon: Icon, group }) => (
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
