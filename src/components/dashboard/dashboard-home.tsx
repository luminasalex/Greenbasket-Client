import { BrandLogo } from "@/components/ui/brand-logo";

interface DashboardHomeProps {
  title: string;
  description: string;
}

export function DashboardHome({ title, description }: DashboardHomeProps) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
      <BrandLogo imageClassName="h-14 w-auto object-contain" />
      <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-panel-gray">
        {description}
      </p>
    </section>
  );
}
