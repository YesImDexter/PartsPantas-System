import { isAuthenticated } from "@/lib/session";
import Link from "next/link";

export default async function Home() {
  await isAuthenticated();
  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 py-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">PartsPantas</h1>
      </header>

      <Link
        href="/requests/new"
        className="block rounded-2xl bg-blue-600 py-5 text-center text-xl font-semibold text-white shadow-md transition hover:bg-blue-700"
      >
        + New request
      </Link>

      <div className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Recent requests
        </h2>
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">
          No requests yet. Create your first one to ask shops for prices.
        </p>
      </div>
    </main>
  );
}
