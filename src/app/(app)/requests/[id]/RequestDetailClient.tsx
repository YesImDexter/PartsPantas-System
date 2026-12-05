"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Nav from "@/components/Nav";
import { formatPrice } from "@/lib/price";
import ShopAvatar from "@/components/ShopAvatar";
import { formatPickup } from "@/lib/templates";

type RequestData = {
  id: number;
  makeName: string;
  modelName: string;
  year: number;
  partName: string;
  note: string | null;
  status: string;
  pickupDate: string | null;
  pickupTime: string | null;
  createdAt: string | null;
};

type RequestShop = { shopId: number; status: string; createdAt: string | null };

// "5 min ago", "2 h ago"
function since(iso: string | null, now: number) {
  if (!iso) return "";
  const mins = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}
type Quote = {
  id: number;
  shopId: number;
  priceSen: number | null;
  rawText: string;
  isChosen: boolean;
  createdAt: string | null;
};
type Message = {
  id: number;
  shopId: number;
  direction: string;
  text: string;
  createdAt: string | null;
};
type Shop = { id: number; name: string; image?: string | null };

export default function RequestDetailClient({
  initialRequest,
  initialRequestShops,
  initialQuotes,
  initialMessages,
  shops,
}: {
  initialRequest: RequestData;
  initialRequestShops: RequestShop[];
  initialQuotes: Quote[];
  initialMessages: Message[];
  shops: Shop[];
}) {
  const [request, setRequest] = useState(initialRequest);
  const [pickupDate, setPickupDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [pickupBusy, setPickupBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const [requestShops, setRequestShops] = useState(initialRequestShops);
  const [quotes, setQuotes] = useState(initialQuotes);
  const [messages, setMessages] = useState(initialMessages);
  const [error, setError] = useState<string | null>(null);
  const [orderPending, setOrderPending] = useState<number | null>(null);
  const [confirmQuote, setConfirmQuote] = useState<Quote | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatShop, setChatShop] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const busyRef = useRef(false);

  const shopName = (id: number) => shops.find((s) => s.id === id)?.name ?? "?";
  const avatar = (id: number, size: "sm" | "md" = "sm") => (
    <ShopAvatar name={shopName(id)} src={shops.find((s) => s.id === id)?.image} size={size} />
  );

  // refresh data every 5 seconds while the page is open
  useEffect(() => {
    const interval = setInterval(async () => {
      if (busyRef.current) return;
      try {
        const res = await fetch(`/api/requests/${request.id}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        setRequestShops(data.requestShops);
        setQuotes(data.quotes);
        setMessages(data.messages);
      } catch {
        // network hiccup: keep polling silently
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [request.id]);

  async function sendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatShop || chatInput.trim().length === 0) return;
    setSending(true);
    busyRef.current = true;
    setError(null);
    try {
      const res = await fetch(`/api/requests/${request.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopId: chatShop, text: chatInput.trim() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not send the message");
        return;
      }
      setChatInput("");
      const refreshed = await fetch(`/api/requests/${request.id}`, {
        cache: "no-store",
      });
      if (refreshed.ok) {
        const data = await refreshed.json();
        setMessages(data.messages);
      }
    } finally {
      setSending(false);
      busyRef.current = false;
    }
  }

  async function placeOrder() {
    if (!confirmQuote) return;
    setOrderPending(confirmQuote.id);
    setError(null);
    try {
      const res = await fetch(`/api/requests/${request.id}/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteId: confirmQuote.id,
          pickupDate: pickupDate || null,
          pickupTime: pickupTime || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not place the order");
        return;
      }
      setConfirmQuote(null);
      setRequest((r) => ({
        ...r,
        status: "ordered",
        pickupDate: pickupDate || null,
        pickupTime: pickupTime || null,
      }));
      const refreshed = await fetch(`/api/requests/${request.id}`, {
        cache: "no-store",
      });
      if (refreshed.ok) {
        const data = await refreshed.json();
        setQuotes(data.quotes);
        setRequestShops(data.requestShops);
        setMessages(data.messages);
      }
    } finally {
      setOrderPending(null);
    }
  }

  const sortedQuotes = [...quotes].sort((a, b) => {
    if (a.priceSen === null) return 1;
    if (b.priceSen === null) return -1;
    return a.priceSen - b.priceSen;
  });
  const cheapestId =
    sortedQuotes.find((q) => q.priceSen !== null && !q.isChosen)?.id ?? null;
  const ordered = request.status !== "open";

  async function setPickedUp(pickedUp: boolean) {
    setPickupBusy(true);
    setError(null);
    const res = await fetch(`/api/requests/${request.id}/pickup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pickedUp }),
    });
    const data = await res.json().catch(() => ({}));
    setPickupBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not update pickup");
      return;
    }
    setRequest((r) => ({ ...r, status: data.status }));
  }

  const noReplyShops = requestShops.filter(
    (rs) =>
      rs.status !== "quoted" &&
      rs.status !== "form_quoted" &&
      rs.status !== "no_stock"
  );
  const noStockShops = requestShops.filter((rs) => rs.status === "no_stock");
  const waitingCount = noReplyShops.filter((rs) => rs.status !== "failed").length;
  const quotedShopIds = new Set(
    quotes.map((q) => q.shopId)
  );
  const chatShops = requestShops.filter((rs) => rs.status !== "failed");

  const time = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <Nav title={`${request.makeName} ${request.modelName}`} />

      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-lg font-semibold text-slate-900">
          {request.partName}
        </p>
        <p className="text-sm text-slate-500">
          {request.makeName} {request.modelName} {request.year}
          {request.note ? ` · ${request.note}` : ""}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-sm font-medium ${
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
          {ordered && (
            <span className="text-sm text-slate-500">
              order placed with {shopName(quotes.find((q) => q.isChosen)?.shopId ?? -1)}
            </span>
          )}
          {ordered && (request.pickupDate || request.pickupTime) && (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-sm font-medium text-slate-700">
              Pickup {formatPickup(request.pickupDate, request.pickupTime)}
            </span>
          )}
          <span className="flex-1" />
          {request.status === "ordered" && (
            <button
              onClick={() => setPickedUp(true)}
              disabled={pickupBusy}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >
              {pickupBusy ? "Saving…" : "Mark as picked up"}
            </button>
          )}
          {request.status === "closed" && (
            <button
              onClick={() => setPickedUp(false)}
              disabled={pickupBusy}
              className="text-sm font-medium text-slate-500 hover:text-slate-800 disabled:opacity-50"
            >
              Undo picked up
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Quotes (cheapest first)
      </h2>
      {sortedQuotes.length === 0 && (
        <p className="mb-6 rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-slate-500">
          No quotes yet. Replies from shops will appear here.
        </p>
      )}

<div className="hidden md:block">
      {sortedQuotes.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="w-10 px-4 py-3">#</th>
                <th className="px-4 py-3">Shop</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3">Their reply</th>
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3 text-right">
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedQuotes.map((quote, i) => {
                const isCheapest = quote.id === cheapestId && !ordered;
                return (
                  <tr
                    key={quote.id}
                    className={
                      quote.isChosen
                        ? "bg-green-50"
                        : isCheapest
                          ? "bg-blue-50/60"
                          : ordered
                            ? "text-slate-400"
                            : ""
                    }
                  >
                    <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {avatar(quote.shopId)}
                        <span className="font-medium text-slate-900">{shopName(quote.shopId)}</span>
                        {quote.isChosen && (
                          <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                            ordered
                          </span>
                        )}
                        {isCheapest && (
                          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                            cheapest
                          </span>
                        )}
                        {quote.rawText.startsWith("Web form:") && (
                          <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
                            via form
                          </span>
                        )}
                      </div>
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-right text-base font-bold tabular-nums ${
                        quote.priceSen === null ? "text-slate-400" : "text-slate-900"
                      }`}
                    >
                      {formatPrice(quote.priceSen)}
                    </td>
                    <td className="max-w-sm px-4 py-3 text-slate-600">
                      <p className="line-clamp-2 break-words" title={quote.rawText}>
                        &ldquo;{quote.rawText}&rdquo;
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                      {time(quote.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!ordered && (
                        <button
                          onClick={() => setConfirmQuote(quote)}
                          className="rounded-lg bg-green-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-green-700"
                        >
                          Order
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
</div>
<div className="md:hidden">
      <div className="space-y-3">
        {sortedQuotes.map((quote, i) => {
          const isCheapest = quote.id === cheapestId && !ordered;
          return (
            <div
              key={quote.id}
              className={`rounded-2xl border bg-white p-4 shadow-sm ${
                quote.isChosen
                  ? "border-green-500 ring-2 ring-green-200"
                  : isCheapest
                    ? "border-blue-400 ring-2 ring-blue-100"
                    : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-3">
                  {avatar(quote.shopId, "md")}
                  <div className="min-w-0">
                  <p className="font-semibold text-slate-900">
                    {shopName(quote.shopId)}
                    {quote.isChosen && (
                      <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                        ordered
                      </span>
                    )}
                    {!quote.isChosen && isCheapest && (
                      <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                        cheapest
                      </span>
                    )}
                    {quote.rawText.startsWith("Web form:") && (
                      <span className="ml-2 rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
                        via form
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {time(quote.createdAt)} · {i + 1} of {sortedQuotes.length}
                  </p>
                  </div>
                </div>
                <p
                  className={`shrink-0 text-xl font-bold ${
                    quote.priceSen === null ? "text-slate-400" : "text-slate-900"
                  }`}
                >
                  {formatPrice(quote.priceSen)}
                </p>
              </div>
              <p className="mt-2 break-words rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                &ldquo;{quote.rawText}&rdquo;
              </p>
              {!ordered && (
                <button
                  onClick={() => setConfirmQuote(quote)}
                  className="mt-3 sticky bottom-4 w-full rounded-xl shadow-lg md:shadow-none bg-green-600 py-3 text-base font-semibold text-white transition hover:bg-green-700"
                >
                  Order
                </button>
              )}
            </div>
          );
        })}
      </div>
</div>

      {(noReplyShops.length > 0 || noStockShops.length > 0) && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
          <h3 className="mb-3 text-sm font-semibold text-slate-600">
            Other shops
            {waitingCount > 0 && !ordered && (
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                {waitingCount} still waiting
              </span>
            )}
          </h3>
          <ul className="space-y-2">
            {noReplyShops.map((rs) =>
              rs.status === "failed" ? (
                <li
                  key={rs.shopId}
                  className="flex items-center justify-between rounded-lg bg-red-50 px-3 py-2.5 text-sm"
                >
                  <span className="flex items-center gap-2 font-medium text-slate-900">
                    {avatar(rs.shopId)}
                    {shopName(rs.shopId)}
                  </span>
                  <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                    Send failed
                  </span>
                </li>
              ) : (
                <li
                  key={rs.shopId}
                  className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm ${
                    rs.status === "opened" ? "bg-blue-50" : "bg-amber-50"
                  }`}
                >
                  <span className="flex items-center gap-2 font-medium text-slate-900">
                    {rs.status !== "opened" && !ordered && (
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
                      </span>
                    )}
                    {avatar(rs.shopId)}
                    {shopName(rs.shopId)}
                  </span>
                  <span className="flex items-center gap-3">
                    {rs.createdAt && (
                      <span className={`text-xs ${rs.status === "opened" ? "text-blue-700" : "text-amber-700"}`}>
                        sent {since(rs.createdAt, now)}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        rs.status === "opened"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {rs.status === "opened" ? "Opened form link" : "Waiting for reply"}
                    </span>
                  </span>
                </li>
              )
            )}
            {noStockShops.map((rs) => (
              <li
                key={rs.shopId}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 text-sm"
              >
                <span className="flex items-center gap-2">
                  <span className="opacity-50 grayscale">{avatar(rs.shopId)}</span>
                  <span className="text-slate-400 line-through decoration-slate-300">
                    {shopName(rs.shopId)}
                  </span>
                </span>
                <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-500">
                  No stock
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* chat threads */}
      {chatShops.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Chat with shops
          </h2>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {chatShops.map((rs) => (
              <button
                key={rs.shopId}
                onClick={() => setChatShop(rs.shopId)}
                className={`flex shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-sm font-medium ${
                  chatShop === rs.shopId
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-300 bg-white text-slate-600"
                }`}
              >
                {avatar(rs.shopId)}
                {shopName(rs.shopId)}
                {quotedShopIds.has(rs.shopId) ? " 💬" : ""}
              </button>
            ))}
          </div>

          {chatShop !== null && (
            <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {messages
                  .filter((m) => m.shopId === chatShop)
                  .map((m) => (
                    <div
                      key={m.id}
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                        m.direction === "out"
                          ? "ml-auto bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      <p className="break-words">{m.text}</p>
                      <p
                        className={`mt-1 text-right text-[10px] ${
                          m.direction === "out"
                            ? "text-blue-200"
                            : "text-slate-400"
                        }`}
                      >
                        {time(m.createdAt)}
                      </p>
                    </div>
                  ))}
                {messages.filter((m) => m.shopId === chatShop).length === 0 && (
                  <p className="py-4 text-center text-sm text-slate-400">
                    No messages yet with {shopName(chatShop)}.
                  </p>
                )}
              </div>
              <form onSubmit={sendChat} className="mt-3 flex gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Message ${shopName(chatShop)}…`}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                />
                <button
                  type="submit"
                  disabled={sending || chatInput.trim().length === 0}
                  className="rounded-xl bg-blue-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50"
                >
                  Send
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* order confirmation (in-page, no browser alert) */}
      {confirmQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Confirm order</h3>
            <p className="mt-2 text-base text-slate-600">
              Order {request.partName.toLowerCase()} from{" "}
              <strong>{shopName(confirmQuote.shopId)}</strong> for{" "}
              <strong>{formatPrice(confirmQuote.priceSen)}</strong>?
            </p>
            <div className="mt-4">
              <p className="mb-1 text-sm font-medium text-slate-700">
                Pickup <span className="font-normal text-slate-400">(optional)</span>
              </p>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={pickupDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="time"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Added to the shop&apos;s order message when filled in.
              </p>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={placeOrder}
                disabled={orderPending !== null}
                className="flex-1 rounded-xl bg-green-600 py-3 text-base font-semibold text-white disabled:opacity-50"
              >
                {orderPending !== null ? "Ordering…" : "Yes, order"}
              </button>
              <button
                onClick={() => {
                  setConfirmQuote(null);
                  setPickupDate("");
                  setPickupTime("");
                }}
                className="flex-1 rounded-xl border border-slate-300 py-3 text-base font-semibold text-slate-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <Link
        href="/"
        className="mt-8 block text-center text-sm font-medium text-blue-600"
      >
        ← Back to home
      </Link>
    </main>
  );
}
