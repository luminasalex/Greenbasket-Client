import Link from "next/link";
import { ArrowLeft, Package } from "lucide-react";

export default function ProductManagementPage() {
  return (
    <section className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-700">
        <Package className="h-5 w-5" aria-hidden="true" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold text-slate-900">
        Product management unavailable
      </h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        The server currently supports public product browsing only. It does not
        provide authorized product listing or create, update, and delete
        endpoints for dashboard users, so these actions are unavailable.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 inline-flex items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Return to dashboard
      </Link>
    </section>
  );
}
