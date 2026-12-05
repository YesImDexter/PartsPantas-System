"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "@/components/Nav";

type Make = { id: number; name: string };
type Model = { id: number; name: string; yearFrom: number; yearTo: number };
type Part = { id: number; name: string; category: string };
type Category = { id: number; name: string };

export default function ListsClient({
  makes,
  models,
  parts,
  categories,
}: {
  makes: Make[];
  models: Model[];
  parts: Part[];
  categories: Category[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [makeName, setMakeName] = useState("");
  const [modelName, setModelName] = useState("");
  const [modelMakeId, setModelMakeId] = useState<number | "">("");
  const [partName, setPartName] = useState("");
  const [partCategoryId, setPartCategoryId] = useState<number | "">("");

  async function add(
    body: Record<string, unknown>,
    reset: () => void
  ): Promise<boolean> {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/cars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not add");
        return false;
      }
      reset();
      router.refresh();
      return true;
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 py-6">
      <Nav title="Lists" />

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-2 text-lg font-semibold text-slate-900">
          Car makes ({makes.length})
        </h2>
        <p className="mb-3 text-sm text-slate-500">
          {makes.map((m) => m.name).join(", ") || "none"}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            add({ kind: "make", name: makeName }, () => setMakeName(""));
          }}
          className="flex gap-2"
        >
          <input
            value={makeName}
            onChange={(e) => setMakeName(e.target.value)}
            placeholder="New make, e.g. Mazda"
            required
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-lg"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-blue-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50"
          >
            Add
          </button>
        </form>
      </section>

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-2 text-lg font-semibold text-slate-900">
          Car models ({models.length})
        </h2>
        <p className="mb-3 line-clamp-3 text-sm text-slate-500">
          {models.map((m) => m.name).join(", ") || "none"}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (modelMakeId === "") return;
            add(
              { kind: "model", name: modelName, makeId: modelMakeId },
              () => setModelName("")
            );
          }}
          className="space-y-2"
        >
          <select
            value={modelMakeId}
            onChange={(e) =>
              setModelMakeId(e.target.value === "" ? "" : Number(e.target.value))
            }
            required
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-lg"
          >
            <option value="">Choose make…</option>
            {makes.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              placeholder="New model, e.g. CX-5"
              required
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-lg"
            />
            <button
              type="submit"
              disabled={busy || modelMakeId === ""}
              className="rounded-xl bg-blue-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50"
            >
              Add
            </button>
          </div>
        </form>
      </section>

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-2 text-lg font-semibold text-slate-900">
          Parts ({parts.length})
        </h2>
        <p className="mb-3 line-clamp-3 text-sm text-slate-500">
          {parts.map((p) => `${p.name} (${p.category})`).join(", ") || "none"}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (partCategoryId === "") return;
            add(
              { kind: "part", name: partName, categoryId: partCategoryId },
              () => setPartName("")
            );
          }}
          className="space-y-2"
        >
          <select
            value={partCategoryId}
            onChange={(e) =>
              setPartCategoryId(
                e.target.value === "" ? "" : Number(e.target.value)
              )
            }
            required
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-lg"
          >
            <option value="">Choose category…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              value={partName}
              onChange={(e) => setPartName(e.target.value)}
              placeholder="New part, e.g. Clutch kit"
              required
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-lg"
            />
            <button
              type="submit"
              disabled={busy || partCategoryId === ""}
              className="rounded-xl bg-blue-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50"
            >
              Add
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
