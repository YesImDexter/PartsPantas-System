"use client";

import { useState } from "react";
import CrudTable from "@/components/CrudTable";

import { formatPrice } from "@/lib/price";

type Row = {
  id: number;
  name: string;
  partNumber: string | null;
  brand: string | null;
  typicalPriceSen: number | null;
  categoryId: number;
  categoryName: string;
};
type Option = { value: number; label: string };

export default function PartsClient({ rows, categories }: { rows: Row[]; categories: Option[] }) {
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const shown = categoryId ? rows.filter((r) => r.categoryId === categoryId) : rows;

  return (
    <CrudTable<Row>
      title="Parts"
      subtitle="Spare parts, grouped by category so the right shops get asked."
      noun="Part"
      rows={shown}
      columns={[
        {
          label: "Part no.",
          render: (r) =>
            r.partNumber ? (
              <span className="font-mono text-xs text-slate-600">{r.partNumber}</span>
            ) : (
              <span className="text-slate-400">—</span>
            ),
        },
        { label: "Part", render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
        {
          label: "Category",
          render: (r) => (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {r.categoryName}
            </span>
          ),
        },
        { label: "Brand", render: (r) => r.brand ?? <span className="text-slate-400">—</span> },
        {
          label: "Typical price",
          className: "text-right",
          render: (r) => <span className="tabular-nums">{formatPrice(r.typicalPriceSen)}</span>,
        },
      ]}
      fields={[
        { name: "partNumber", label: "Part number", placeholder: "e.g. PP-ENG-008" },
        { name: "name", label: "Part", placeholder: "e.g. Clutch kit", required: true },
        { name: "categoryId", label: "Category", type: "select", options: categories, required: true },
        { name: "brand", label: "Brand", placeholder: "e.g. Bosch" },
        { name: "typicalPrice", label: "Typical price (RM)", type: "number", placeholder: "e.g. 120" },
      ]}
      emptyValues={{ partNumber: "", name: "", brand: "", typicalPrice: "", categoryId: categoryId ? String(categoryId) : "" }}
      toValues={(r) => ({
        partNumber: r.partNumber ?? "",
        name: r.name,
        categoryId: String(r.categoryId),
        brand: r.brand ?? "",
        typicalPrice: r.typicalPriceSen === null ? "" : String(r.typicalPriceSen / 100),
      })}
      searchText={(r) => `${r.partNumber ?? ""} ${r.name} ${r.brand ?? ""} ${r.categoryName}`}
      create={{
        url: "/api/cars",
        body: (v) => ({
          kind: "part",
          name: v.name,
          categoryId: Number(v.categoryId),
          partNumber: v.partNumber,
          brand: v.brand,
          typicalPrice: v.typicalPrice,
        }),
      }}
      update={{
        url: (id) => `/api/parts/${id}`,
        body: (v) => ({
          name: v.name,
          categoryId: Number(v.categoryId),
          partNumber: v.partNumber,
          brand: v.brand,
          typicalPrice: v.typicalPrice,
        }),
      }}
      deleteUrl={(id) => `/api/parts/${id}`}
      toolbar={
        <select
          value={categoryId ?? ""}
          onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      }
    />
  );
}
