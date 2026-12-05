import { db, schema } from "@/db";
import { desc } from "drizzle-orm";
import Link from "next/link";
import { formatPrice } from "@/lib/price";
import { formatPickup } from "@/lib/templates";
import Nav from "@/components/Nav";
import ClickableRow from "@/components/ClickableRow";
import DashboardCards, { type DashboardStats } from "@/components/DashboardCards";
import NewRequestButton from "@/components/NewRequestButton";
import { getNewRequestData } from "@/lib/newRequestData";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [recentRequests, quotes, requestShops, formData, parts, allRequests, shops] = await Promise.all([
    db
      .select()
      .from(schema.requests)
      .orderBy(desc(schema.requests.id))
      .limit(20),
    db.select().from(schema.quotes),
    db.select().from(schema.requestShops),
    getNewRequestData(),
    db.select({ id: schema.parts.id, name: schema.parts.name }).from(schema.parts),
    db
      .select({
        id: schema.requests.id,
        status: schema.requests.status,
        pickupDate: schema.requests.pickupDate,
        pickupTime: schema.requests.pickupTime,
        createdAt: schema.requests.createdAt,
        partText: schema.requests.partText,
        partId: schema.requests.partId,
        makeName: schema.requests.makeName,
        modelName: schema.requests.modelName,
      })
      .from(schema.requests),
    db
      .select({ active: schema.shops.active, chatId: schema.shops.telegramChatId })
      .from(schema.shops),
  ]);
  // older requests saved only the part id, so fall back to the parts table
  const partName = new Map(parts.map((p) => [p.id, p.name]));

  // summary cards
  const openIds = new Set(allRequests.filter((r) => r.status === "open").map((r) => r.id));
  const openRs = requestShops.filter((rs) => openIds.has(rs.requestId));
  const chosen = quotes.filter((q) => q.isChosen);
  // what choosing the cheapest saved vs the highest quote on the same request
  const savedSen = chosen.reduce((sum, q) => {
    const prices = quotes
      .filter((o) => o.requestId === q.requestId && o.priceSen !== null)
      .map((o) => o.priceSen!);
    return prices.length > 1 && q.priceSen !== null ? sum + Math.max(...prices) - q.priceSen : sum;
  }, 0);
  const activeShops = shops.filter((s) => s.active);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    return d;
  });
  const perDay = days.map((d, i) => {
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    return {
      label: i === 6 ? "Today" : d.toLocaleDateString("en-MY", { weekday: "short" }),
      count: allRequests.filter((r) => r.createdAt && r.createdAt >= d && r.createdAt < next).length,
    };
  });

  const stats: DashboardStats = {
    open: openIds.size,
    total: allRequests.length,
    newThisWeek: perDay.reduce((n, d) => n + d.count, 0),
    perDay,
    replies: {
      replied: openRs.filter((rs) => rs.status === "quoted" || rs.status === "form_quoted").length,
      waiting: openRs.filter((rs) => rs.status === "sent" || rs.status === "opened").length,
      noStock: openRs.filter((rs) => rs.status === "no_stock").length,
    },
    pickups: allRequests
      .filter((r) => r.status === "ordered")
      .sort((a, b) =>
        // scheduled pickups first, earliest first
        `${a.pickupDate ?? "9999"} ${a.pickupTime ?? ""}`.localeCompare(
          `${b.pickupDate ?? "9999"} ${b.pickupTime ?? ""}`
        )
      )
      .map((r) => ({
        id: r.id,
        part: r.partText ?? (r.partId !== null ? partName.get(r.partId) : null) ?? "Part",
        car: `${r.makeName} ${r.modelName}`,
        when: formatPickup(r.pickupDate, r.pickupTime),
      })),
    ordered: allRequests.filter((r) => r.status !== "open").length,
    spentSen: chosen.reduce((sum, q) => sum + (q.priceSen ?? 0), 0),
    savedSen,
    shopsConnected: activeShops.filter((s) => s.chatId !== null).length,
    shopsActive: activeShops.length,
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <Nav
        title="Dashboard"
        subtitle="Recent part requests and the quotes shops sent back."
        actions={<NewRequestButton data={formData} />}
      />

      <DashboardCards s={stats} />

      {recentRequests.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No requests yet. Create your first one to ask shops for prices.
        </p>
      ) : (
        <>
          {/* phone: stacked cards */}
          <div className="space-y-3 md:hidden">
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
              return (
                <Link
                  key={request.id}
                  href={`/requests/${request.id}`}
                  className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm active:bg-blue-50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {request.partText ??
                          (request.partId !== null ? partName.get(request.partId) : null) ??
                          "Part"}
                      </p>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {request.makeName} {request.modelName} {request.year}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                        request.status === "open"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-green-50 text-green-700"
                      }`}
                    >
                      {request.status}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-slate-500">
                      {requestQuotes.length} {requestQuotes.length === 1 ? "quote" : "quotes"}
                      {request.status === "open" && waiting > 0 ? ` · ${waiting} pending` : ""}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {cheapest !== null ? formatPrice(cheapest) : "–"}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* tablet and up: table */}
          <div className="hidden rounded-xl border border-slate-200 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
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
                  <ClickableRow
                    key={request.id}
                    href={href}
                    label={`Open request ${request.id}`}
                  >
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
                        className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
                          request.status === "open"
                            ? "bg-blue-50 text-blue-700"
                            : request.status === "ordered"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-green-50 text-green-700"
                        }`}
                      >
                        {request.status === "open"
                          ? "open"
                          : request.status === "ordered"
                            ? "pending pickup"
                            : "picked up"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {request.createdAt?.toLocaleDateString("en-MY")}
                    </td>
                  </ClickableRow>
                );
              })}
            </tbody>
          </table>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
