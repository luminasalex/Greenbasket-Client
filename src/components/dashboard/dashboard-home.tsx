import { BrandLogo } from "@/components/ui/brand-logo";

interface DashboardHomeProps {
  title: string;
  description: string;
}

export function DashboardHome({ title, description }: DashboardHomeProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <BrandLogo imageClassName="h-16 w-auto object-contain" />
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
        {description}
      </p>
    </section>
  );
}
