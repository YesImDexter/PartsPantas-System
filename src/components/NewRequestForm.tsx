"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ShopAvatar from "@/components/ShopAvatar";

type Make = { id: number; name: string };
type Model = {
  id: number;
  makeId: number;
  name: string;
  yearFrom: number;
  yearTo: number;
};
type Category = { id: number; name: string };
type Part = { id: number; name: string; categoryId: number };
type Shop = {
  id: number;
  name: string;
  telegramChatId: number | null;
  categoryIds: number[];
  image?: string | null;
};

export type NewRequestData = {
  makes: Make[];
  models: Model[];
  parts: Part[];
  categories: Category[];
  shops: Shop[];
};

export default function NewRequestForm({
  makes,
  models,
  parts,
  categories,
  shops,
  onCancel,
}: NewRequestData & { onCancel?: () => void }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [makeId, setMakeId] = useState<number | "">("");
  const [modelId, setModelId] = useState<number | "">("");
  const [year, setYear] = useState<number | "">("");
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [partId, setPartId] = useState<number | "other">("other");
  const [partText, setPartText] = useState("");
  const [note, setNote] = useState("");
  const [selectedShopIds, setSelectedShopIds] = useState<number[] | null>(null);

  const modelOptions = useMemo(
    () => models.filter((m) => m.makeId === makeId),
    [models, makeId]
  );

  const selectedModel = models.find((m) => m.id === modelId);

  const years = useMemo(() => {
    if (!selectedModel) return [];
    const out: number[] = [];
    for (let y = selectedModel.yearTo; y >= selectedModel.yearFrom; y--) out.push(y);
    return out;
  }, [selectedModel]);

  const partOptions = useMemo(
    () => parts.filter((p) => p.categoryId === categoryId),
    [parts, categoryId]
  );

  // shops tagged with the chosen category are auto-ticked once; the client
  // can still change the ticks afterwards
  const categoryShops = useMemo(
    () =>
      shops.filter(
        (s) =>
          categoryId !== "" &&
          s.categoryIds.includes(categoryId) &&
          s.telegramChatId !== null
      ),
    [shops, categoryId]
  );

  const effectiveShopIds =
    selectedShopIds ?? categoryShops.map((s) => s.id);

  const canSend =
    makeId !== "" &&
    modelId !== "" &&
    year !== "" &&
    categoryId !== "" &&
    (partId !== "other" || partText.trim().length > 0) &&
    effectiveShopIds.length > 0;

  function changeMake(value: string) {
    setMakeId(value === "" ? "" : Number(value));
    setModelId("");
    setYear("");
  }

  function changeModel(value: string) {
    setModelId(value === "" ? "" : Number(value));
    setYear("");
  }

  function changeCategory(value: string) {
    setCategoryId(value === "" ? "" : Number(value));
    setPartId("other");
    setPartText("");
    setSelectedShopIds(null); // recompute auto-ticks for the new category
  }

  function toggleShop(id: number) {
    const current = effectiveShopIds;
    setSelectedShopIds(
      current.includes(id) ? current.filter((s) => s !== id) : [...current, id]
    );
  }

  async function send() {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          makeId,
          modelId,
          year,
          categoryId,
          partId: partId === "other" ? null : partId,
          partText: partId === "other" ? partText.trim() : null,
          note: note.trim() || null,
          shopIds: effectiveShopIds,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not send the request");
        return;
      }
      const data = await res.json();
      router.push(`/requests/${data.request.id}`);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";
  const labelClass = "mb-1 block text-sm font-medium text-slate-700";

  return (
    <div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label htmlFor="make" className={labelClass}>
            Manufacturer
          </label>
          <select
            id="make"
            value={makeId}
            onChange={(e) => changeMake(e.target.value)}
            className={inputClass}
          >
            <option value="">Choose manufacturer…</option>
            {makes.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="model" className={labelClass}>
            Model
          </label>
          <select
            id="model"
            value={modelId}
            onChange={(e) => changeModel(e.target.value)}
            disabled={makeId === ""}
            className={`${inputClass} disabled:bg-slate-50`}
          >
            <option value="">
              {makeId === "" ? "Choose a manufacturer first…" : "Choose model…"}
            </option>
            {modelOptions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="year" className={labelClass}>
            Year
          </label>
          <select
            id="year"
            value={year}
            onChange={(e) => setYear(e.target.value === "" ? "" : Number(e.target.value))}
            disabled={modelId === ""}
            className={`${inputClass} disabled:bg-slate-50`}
          >
            <option value="">
              {modelId === "" ? "Choose a model first…" : "Choose year…"}
            </option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 md:col-span-3 md:grid-cols-2">
        <div>
          <label htmlFor="category" className={labelClass}>
            Part category
          </label>
          <select
            id="category"
            value={categoryId}
            onChange={(e) => changeCategory(e.target.value)}
            className={inputClass}
          >
            <option value="">Choose category…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="part" className={labelClass}>
            Part
          </label>
          <select
            id="part"
            value={partId}
            onChange={(e) =>
              setPartId(
                e.target.value === "other" ? "other" : Number(e.target.value)
              )
            }
            disabled={categoryId === ""}
            className={`${inputClass} disabled:bg-slate-50`}
          >
            <option value="other">Other (type it below)</option>
            {partOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        </div>

        {partId === "other" && (
          <div className="md:col-span-3">
            <label htmlFor="partText" className={labelClass}>
              Part name
            </label>
            <input
              id="partText"
              value={partText}
              onChange={(e) => setPartText(e.target.value)}
              placeholder="e.g. Power window switch"
              className={inputClass}
            />
          </div>
        )}

        <div className="md:col-span-3">
          <label htmlFor="note" className={labelClass}>
            Note (optional)
          </label>
          <textarea
            id="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="e.g. Need original (ori) only"
            className={inputClass}
          />
        </div>
      </div>

      {categoryId !== "" && (
        <div className="mt-5 border-t border-slate-200 pt-4">
          <h3 className="mb-1 text-sm font-semibold text-slate-900">Shops</h3>
          <p className="mb-3 text-xs text-slate-500">
            Shops with this category are ticked. Untick any you don&apos;t want
            to ask. Not-connected shops cannot be ticked.
          </p>
          {shops.length === 0 && (
            <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
              No active shops. Add shops first on the Shops page.
            </p>
          )}
          <div className="grid max-h-56 grid-cols-2 gap-2 overflow-y-auto md:grid-cols-2">
            {shops.map((shop) => {
              const connected = shop.telegramChatId !== null;
              const inCategory = shop.categoryIds.includes(categoryId);
              const checked = effectiveShopIds.includes(shop.id);
              return (
                <label
                  key={shop.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 ${
                    checked ? "border-blue-500 bg-blue-50" : "border-slate-200"
                  } ${!connected ? "opacity-50" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!connected}
                    onChange={() => toggleShop(shop.id)}
                    className="h-4 w-4"
                  />
                  <ShopAvatar name={shop.name} src={shop.image} size="sm" />
                  <span className="flex-1 text-sm font-medium text-slate-900">
                    {shop.name}
                  </span>
                  {!connected && (
                    <span className="text-xs font-medium text-amber-600">
                      Not connected
                    </span>
                  )}
                  {connected && !inCategory && (
                    <span className="text-xs text-slate-400">other category</span>
                  )}
                </label>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-5 flex justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
        <button
          onClick={send}
          disabled={busy || !canSend}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {busy ? "Sending…" : "Send to shops"}
        </button>
      </div>
    </div>
  );
}
