import { Clock3 } from "lucide-react";

export default function PendingApprovalPage() {
  return (
    <section className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
        <Clock3 className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold text-slate-900">
        Approval pending
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Your store manager account is awaiting administrator approval. You can
        access the store dashboard after your profile is approved.
      </p>
    </section>
  );
}
