import Link from "next/link";
import { db, schema } from "@/db";
import { desc } from "drizzle-orm";
import { formatPrice } from "@/lib/price";
import Nav from "@/components/Nav";
import NewRequestButton from "@/components/NewRequestButton";
import { getNewRequestData } from "@/lib/newRequestData";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [recentRequests, quotes, requestShops, formData, parts] = await Promise.all([
    db
      .select()
      .from(schema.requests)
      .orderBy(desc(schema.requests.id))
      .limit(20),
    db.select().from(schema.quotes),
    db.select().from(schema.requestShops),
    getNewRequestData(),
    db.select({ id: schema.parts.id, name: schema.parts.name }).from(schema.parts),
  ]);
  // older requests saved only the part id, so fall back to the parts table
  const partName = new Map(parts.map((p) => [p.id, p.name]));

  return (
    <main className="mx-auto max-w-6xl px-8 py-8">
      <Nav
        title="Dashboard"
        subtitle="Recent part requests and the quotes shops sent back."
        actions={<NewRequestButton data={formData} />}
      />

      {recentRequests.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No requests yet. Create your first one to ask shops for prices.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Part</th>
                <th className="px-4 py-3">Car</th>
                <th className="px-4 py-3">Quotes</th>
                <th className="px-4 py-3">Cheapest</th>
                <th className="px-4 py-3">Pending</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentRequests.map((request) => {
                const requestQuotes = quotes.filter(
                  (q) => q.requestId === request.id
                );
                const prices = requestQuotes
                  .map((q) => q.priceSen)
                  .filter((p): p is number => p !== null);
                const cheapest = prices.length > 0 ? Math.min(...prices) : null;
                const waiting = requestShops.filter(
                  (rs) =>
                    rs.requestId === request.id &&
                    rs.status !== "quoted" &&
                    rs.status !== "form_quoted" &&
                    rs.status !== "no_stock"
                ).length;
                const href = `/requests/${request.id}`;

                return (
                  <tr key={request.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-400">{request.id}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {request.partText ??
                        (request.partId !== null ? partName.get(request.partId) : null) ??
                        "Part"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {request.makeName} {request.modelName} {request.year}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {requestQuotes.length}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {cheapest !== null ? formatPrice(cheapest) : "–"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {request.status === "open" && waiting > 0 ? waiting : "–"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          request.status === "open"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-green-50 text-green-700"
                        }`}
                      >
                        {request.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {request.createdAt?.toLocaleDateString("en-MY")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={href}
                        className="inline-block rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
