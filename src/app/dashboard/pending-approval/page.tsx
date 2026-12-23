import { Clock3 } from "lucide-react";

export default function PendingApprovalPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center py-8">
      <section className="w-full max-w-xl rounded-2xl border border-amber-200/80 bg-white p-7 text-center shadow-card sm:p-9">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/80">
          <Clock3 className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-amber-700">
          Store manager status
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Approval pending
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-panel-gray">
          Your store manager account is awaiting administrator approval. You can
          access the store dashboard after your profile is approved.
        </p>
      </section>
    </div>
  );
}
