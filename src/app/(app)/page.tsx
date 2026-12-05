import { db, schema } from "@/db";
import { desc } from "drizzle-orm";
import { formatPrice } from "@/lib/price";
import { formatPickup } from "@/lib/templates";
import Nav from "@/components/Nav";
import ClickableRow from "@/components/ClickableRow";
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
  const waiting = requestShops.filter(
    (rs) => openIds.has(rs.requestId) && (rs.status === "sent" || rs.status === "opened")
  ).length;
  const pendingPickup = allRequests.filter((r) => r.status === "ordered");
  // earliest scheduled pickup among them, e.g. "Sun, 6 Dec 2026 at 2:30 pm"
  const nextScheduled = pendingPickup
    .filter((r) => r.pickupDate)
    .sort((a, b) =>
      `${a.pickupDate} ${a.pickupTime ?? ""}`.localeCompare(`${b.pickupDate} ${b.pickupTime ?? ""}`)
    )[0];
  const nextPickup = nextScheduled
    ? formatPickup(nextScheduled.pickupDate, nextScheduled.pickupTime)
    : "";
  const chosen = quotes.filter((q) => q.isChosen);
  const orderedCount = allRequests.filter((r) => r.status !== "open").length;
  const orderValue = chosen.reduce((sum, q) => sum + (q.priceSen ?? 0), 0);
  // what choosing the cheapest saved vs the highest quote on the same request
  const saved = chosen.reduce((sum, q) => {
    const prices = quotes
      .filter((o) => o.requestId === q.requestId && o.priceSen !== null)
      .map((o) => o.priceSen!);
    return prices.length > 1 && q.priceSen !== null ? sum + Math.max(...prices) - q.priceSen : sum;
  }, 0);
  const activeShops = shops.filter((s) => s.active);
  const connectedShops = activeShops.filter((s) => s.chatId !== null).length;

  const cards: { label: string; value: string | number; note: string; tone: string }[] = [
    {
      label: "Open requests",
      value: openIds.size,
      note: `${allRequests.length} total`,
      tone: "border-blue-100 bg-blue-50",
    },
    {
      label: "Waiting for replies",
      value: waiting,
      note: waiting === 0 ? "all shops answered" : "shops yet to answer",
      tone: waiting > 0 ? "border-amber-100 bg-amber-50" : "border-slate-200 bg-white",
    },
    {
      label: "Pending pickup",
      value: pendingPickup.length,
      note:
        pendingPickup.length === 0
          ? "nothing to collect"
          : nextPickup
            ? `next: ${nextPickup}`
            : "ordered, not collected",
      tone: pendingPickup.length > 0 ? "border-amber-100 bg-amber-50" : "border-slate-200 bg-white",
    },
    {
      label: "Orders confirmed",
      value: orderedCount,
      note:
        orderedCount === 0
          ? "none yet"
          : saved > 0
            ? `${formatPrice(orderValue)} · saved ${formatPrice(saved)}`
            : formatPrice(orderValue),
      tone: "border-green-100 bg-green-50",
    },
    {
      label: "Shops connected",
      value: `${connectedShops}/${activeShops.length}`,
      note: "on Telegram",
      tone:
        connectedShops < activeShops.length
          ? "border-amber-100 bg-amber-50"
          : "border-green-100 bg-green-50",
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-8 py-8">
      <Nav
        title="Dashboard"
        subtitle="Recent part requests and the quotes shops sent back."
        actions={<NewRequestButton data={formData} />}
      />

      <div className="mb-6 grid grid-cols-5 gap-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className={`rounded-xl border p-4 shadow-sm ${c.tone}`}
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{c.label}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{c.value}</p>
            <p className="mt-1 truncate text-xs text-slate-500" title={c.note}>
              {c.note}
            </p>
          </div>
        ))}
      </div>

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
      )}
    </main>
  );
}
