import Link from "next/link";
import { db, schema } from "@/db";
import { desc } from "drizzle-orm";
import { formatPrice } from "@/lib/price";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [recentRequests, quotes, requestShops] = await Promise.all([
    db
      .select()
      .from(schema.requests)
      .orderBy(desc(schema.requests.id))
      .limit(20),
    db.select().from(schema.quotes),
    db.select().from(schema.requestShops),
  ]);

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

        {recentRequests.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">
            No requests yet. Create your first one to ask shops for prices.
          </p>
        )}

        <div className="space-y-3">
          {recentRequests.map((request) => {
            const requestQuotes = quotes.filter(
              (q) => q.requestId === request.id
            );
            const prices = requestQuotes
              .map((q) => q.priceSen)
              .filter((p): p is number => p !== null);
            const cheapest =
              prices.length > 0 ? Math.min(...prices) : null;
            const waiting = requestShops.filter(
              (rs) => rs.requestId === request.id && rs.status !== "quoted"
            ).length;

            return (
              <Link
                key={request.id}
                href={`/requests/${request.id}`}
                className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-400"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {request.partText ?? "Part"}
                    </p>
                    <p className="text-sm text-slate-500">
                      {request.makeName} {request.modelName} {request.year}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-sm font-medium ${
                      request.status === "open"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-green-50 text-green-700"
                    }`}
                  >
                    {request.status}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {requestQuotes.length} quote
                  {requestQuotes.length === 1 ? "" : "s"}
                  {cheapest !== null && (
                    <>
                      {" · "}
                      <span className="font-semibold text-slate-900">
                        cheapest {formatPrice(cheapest)}
                      </span>
                    </>
                  )}
                  {request.status === "open" && waiting > 0 && (
                    <> · {waiting} pending</>
                  )}
                </p>
              </Link>
            );
          })}
        </div>
      </div>

      <nav className="mt-8 flex justify-center gap-2 text-sm">
        <Link
          href="/shops"
          className="rounded-lg px-3 py-1.5 font-medium text-slate-500 hover:bg-slate-100"
        >
          Shops
        </Link>
        <Link
          href="/lists"
          className="rounded-lg px-3 py-1.5 font-medium text-slate-500 hover:bg-slate-100"
        >
          Lists
        </Link>
      </nav>
    </main>
  );
}
