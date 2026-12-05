"use client";

import { useState } from "react";

type Props = {
  token: string;
  requestStatus: string;
  makeName: string;
  modelName: string;
  year: number;
  partName: string;
  note: string | null;
};

// Public quote form for a partner shop. Submits to /api/quote/[token],
// which validates the token again server-side.
export default function QuoteFormClient({
  token,
  requestStatus,
  makeName,
  modelName,
  year,
  partName,
  note,
}: Props) {
  const [inStock, setInStock] = useState<boolean | null>(null);
  const [price, setPrice] = useState("");
  const [conditionNote, setConditionNote] = useState("");
  const [pickupNote, setPickupNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const closed = requestStatus !== "open";
  const priceInvalid =
    inStock === true && !/^\d+(\.\d{1,2})?$/.test(price.trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (inStock === null) {
      setError("Choose in stock or out of stock first.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/quote/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inStock: inStock === true,
          price: inStock === true ? price.trim() : undefined,
          conditionNote: conditionNote || undefined,
          pickupNote: pickupNote || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not submit the form. Please try again.");
        return;
      }
      setDone(true);
    } catch {
      setError("Could not submit the form. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (closed) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6">
        <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">PartsPantas</h1>
          <p className="mt-3 text-sm text-slate-600">
            This request is already ordered or closed, so no more quotes are
            accepted. Terima kasih!
          </p>
        </div>
      </main>
    );
  }

  if (done) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6">
        <div className="w-full rounded-2xl border border-green-300 bg-green-50 p-8 text-center shadow-sm">
          <h1 className="text-lg font-bold text-green-800">Terima kasih!</h1>
          <p className="mt-3 text-sm text-green-700">
            Your answer has been sent to PartsPantas.
            {inStock === true && price && ` Your price: RM ${price.trim()}`}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 py-6 sm:px-6 sm:py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h1 className="text-lg font-bold text-slate-900">Price request</h1>
        <p className="mt-1 text-sm text-slate-500">
          Reply to this request with your stock and price.
        </p>

        <div className="mt-4 rounded-xl bg-slate-50 p-4">
          <p className="break-words font-semibold text-slate-900">{partName}</p>
          <p className="mt-0.5 text-sm text-slate-600">
            {makeName} {modelName} {year}
          </p>
          {note && <p className="mt-2 text-sm text-slate-500">Note: {note}</p>}
        </div>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700">Stock</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setInStock(true)}
                className={`min-h-[48px] flex-1 rounded-xl border py-3 text-base font-semibold ${
                  inStock === true
                    ? "border-green-600 bg-green-600 text-white"
                    : "border-slate-300 bg-white text-slate-600"
                }`}
              >
                In stock
              </button>
              <button
                type="button"
                onClick={() => setInStock(false)}
                className={`min-h-[48px] flex-1 rounded-xl border py-3 text-base font-semibold ${
                  inStock === false
                    ? "border-red-600 bg-red-600 text-white"
                    : "border-slate-300 bg-white text-slate-600"
                }`}
              >
                Out of stock
              </button>
            </div>
          </div>

          {inStock === true && (
            <div>
              <label htmlFor="price" className="mb-1.5 block text-sm font-medium text-slate-700">
                Price in RM
              </label>
              <input
                id="price"
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 180 or 180.50"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base"
              />
              {priceInvalid && price.trim() !== "" && (
                <p className="mt-1 text-xs text-red-600">
                  Enter a number like 180 or 180.50 (up to 2 decimals).
                </p>
              )}
            </div>
          )}

          {inStock === true && (
            <>
              <div>
                <label htmlFor="condition" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Condition or brand{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="condition"
                  value={conditionNote}
                  onChange={(e) => setConditionNote(e.target.value)}
                  placeholder="e.g. ori, aftermarket"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                />
              </div>
              <div>
                <label htmlFor="pickup" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Pickup or delivery{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="pickup"
                  value={pickupNote}
                  onChange={(e) => setPickupNote(e.target.value)}
                  placeholder="e.g. pickup tomorrow, COD Klang"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                />
              </div>
            </>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
          )}

          <div className="sticky bottom-0 -mx-4 bg-white px-4 pb-1 pt-3 sm:static sm:mx-0 sm:bg-transparent sm:p-0">
            <button
              type="submit"
              disabled={submitting || inStock === null || priceInvalid}
              className="w-full rounded-xl bg-blue-600 py-4 text-base font-semibold text-white shadow-lg transition hover:bg-blue-700 disabled:opacity-50 sm:shadow-none"
            >
              {submitting ? "Sending…" : "Submit"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
