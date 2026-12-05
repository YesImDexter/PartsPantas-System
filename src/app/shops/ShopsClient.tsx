"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";

export type ShopWithCategories = {
  id: number;
  name: string;
  phone: string | null;
  telegramChatId: number | null;
  joinCode: string;
  active: boolean;
  createdAt: string | null;
  categoryIds: number[];
  categoryNames: string[];
};

type Category = { id: number; name: string };

type EditDraft = {
  name: string;
  phone: string;
  categoryIds: number[];
  active: boolean;
};

export default function ShopsClient({
  initialShops,
  categories,
  botUsername,
  joinLinks,
  qrCodes,
}: {
  initialShops: ShopWithCategories[];
  categories: Category[];
  botUsername: string;
  joinLinks: Record<string, string>;
  qrCodes: Record<string, string>;
}) {
  const router = useRouter();
  const [shops, setShops] = useState(initialShops);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // add form
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newCategoryIds, setNewCategoryIds] = useState<number[]>([]);

  // edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<EditDraft | null>(null);

  function toggleCategory(
    list: number[],
    setList: (v: number[]) => void,
    id: number
  ) {
    setList(list.includes(id) ? list.filter((c) => c !== id) : [...list, id]);
  }

  async function reload() {
    const res = await fetch("/api/shops", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setShops(
        data.shops.map((s: ShopWithCategories & { categoryIds?: number[] }) => ({
          ...s,
          createdAt: s.createdAt ?? null,
          categoryIds: s.categoryIds ?? [],
          categoryNames: (s.categoryIds ?? []).map(
            (id) => categories.find((c) => c.id === id)?.name ?? "?"
          ),
        }))
      );
      router.refresh();
    }
  }

  async function addShop(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          phone: newPhone,
          categoryIds: newCategoryIds,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not add shop");
        return;
      }
      setNewName("");
      setNewPhone("");
      setNewCategoryIds([]);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  function startEdit(shop: ShopWithCategories) {
    setEditingId(shop.id);
    setError(null);
    setDraft({
      name: shop.name,
      phone: shop.phone ?? "",
      categoryIds: [...shop.categoryIds],
      active: shop.active,
    });
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft || editingId == null) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/shops/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name,
          phone: draft.phone,
          categoryIds: draft.categoryIds,
          active: draft.active,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not save shop");
        return;
      }
      setEditingId(null);
      setDraft(null);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 py-6">
      <Nav title="Shops" />

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {shops.length === 0 && (
        <p className="mb-6 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">
          No shops yet. Add your first shop below.
        </p>
      )}

      <div className="space-y-4">
        {shops.map((shop) => (
          <div
            key={shop.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            {editingId === shop.id && draft ? (
              <form onSubmit={saveEdit} className="space-y-3">
                <input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="Shop name"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-lg"
                />
                <input
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  placeholder="Phone (optional)"
                  inputMode="tel"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-lg"
                />
                <div>
                  <p className="mb-1.5 text-sm font-medium text-slate-600">
                    Categories
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((c) => (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() =>
                          toggleCategory(
                            draft.categoryIds,
                            (v) => setDraft({ ...draft, categoryIds: v }),
                            c.id
                          )
                        }
                        className={`rounded-full border px-3 py-1.5 text-sm ${
                          draft.categoryIds.includes(c.id)
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-300 bg-white text-slate-600"
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex items-center gap-3 text-lg">
                  <input
                    type="checkbox"
                    checked={draft.active}
                    onChange={(e) =>
                      setDraft({ ...draft, active: e.target.checked })
                    }
                    className="h-5 w-5"
                  />
                  Active
                </label>
                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 rounded-xl bg-blue-600 py-3 text-base font-semibold text-white disabled:opacity-50"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setDraft(null);
                    }}
                    className="flex-1 rounded-xl border border-slate-300 py-3 text-base font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      {shop.name}
                      {!shop.active && (
                        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                          inactive
                        </span>
                      )}
                    </h3>
                    {shop.phone && (
                      <p className="text-sm text-slate-500">{shop.phone}</p>
                    )}
                  </div>
                  <button
                    onClick={() => startEdit(shop)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600"
                  >
                    Edit
                  </button>
                </div>

                <p className="mt-2 text-sm text-slate-600">
                  <span className="font-medium">Categories:</span>{" "}
                  {shop.categoryNames.length > 0
                    ? shop.categoryNames.join(", ")
                    : "none"}
                </p>

                <div className="mt-2 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium ${
                      shop.telegramChatId
                        ? "bg-green-50 text-green-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        shop.telegramChatId ? "bg-green-500" : "bg-amber-500"
                      }`}
                    />
                    {shop.telegramChatId ? "Connected" : "Not connected"}
                  </span>
                </div>

                {joinLinks[shop.id] && (
                  <div className="mt-3 rounded-xl bg-slate-50 p-3">
                    <p className="mb-2 text-xs text-slate-500">
                      Share this link or QR with the shop. They open it in
                      Telegram and press Start.
                    </p>
                    <div className="flex items-start gap-3">
                      {qrCodes[shop.id] && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={qrCodes[shop.id]}
                          alt={`QR code for ${shop.name}`}
                          width={90}
                          height={90}
                          className="rounded-lg bg-white"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <a
                          href={joinLinks[shop.id]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block truncate text-sm font-medium text-blue-600"
                        >
                          {joinLinks[shop.id]}
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        ))}
      </div>

      <form
        onSubmit={addShop}
        className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Add shop</h2>
        <div className="space-y-3">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Shop name"
            required
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-lg"
          />
          <input
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="Phone (optional)"
            inputMode="tel"
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-lg"
          />
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-600">
              Categories
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() =>
                    toggleCategory(newCategoryIds, setNewCategoryIds, c.id)
                  }
                  className={`rounded-full border px-3 py-1.5 text-sm ${
                    newCategoryIds.includes(c.id)
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-300 bg-white text-slate-600"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <button
            type="submit"
            disabled={busy || newName.trim().length === 0}
            className="w-full rounded-xl bg-blue-600 py-3 text-base font-semibold text-white disabled:opacity-50"
          >
            Add shop
          </button>
        </div>
      </form>

      {!botUsername && (
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
          TELEGRAM_BOT_USERNAME is not set, so join links are hidden. Set it in
          your environment to enable them.
        </p>
      )}
    </main>
  );
}
