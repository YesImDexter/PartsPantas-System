"use client";

import { useState } from "react";
import CrudTable from "@/components/CrudTable";

type Row = { id: number; name: string; categoryId: number; categoryName: string };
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
        { label: "Part", render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
        {
          label: "Category",
          render: (r) => (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {r.categoryName}
            </span>
          ),
        },
      ]}
      fields={[
        { name: "name", label: "Part", placeholder: "e.g. Clutch kit", required: true },
        { name: "categoryId", label: "Category", type: "select", options: categories, required: true },
      ]}
      emptyValues={{ name: "", categoryId: categoryId ? String(categoryId) : "" }}
      toValues={(r) => ({ name: r.name, categoryId: String(r.categoryId) })}
      searchText={(r) => `${r.name} ${r.categoryName}`}
      create={{
        url: "/api/cars",
        body: (v) => ({ kind: "part", name: v.name, categoryId: Number(v.categoryId) }),
      }}
      update={{
        url: (id) => `/api/parts/${id}`,
        body: (v) => ({ name: v.name, categoryId: Number(v.categoryId) }),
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
