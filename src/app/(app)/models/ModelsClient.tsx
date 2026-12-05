"use client";

import { useState } from "react";
import CrudTable from "@/components/CrudTable";

type Row = {
  id: number;
  name: string;
  makeId: number;
  makeName: string;
  yearFrom: number;
  yearTo: number;
};
type Option = { value: number; label: string };

export default function ModelsClient({
  rows,
  makes,
  initialMakeId,
}: {
  rows: Row[];
  makes: Option[];
  initialMakeId: number | null;
}) {
  const [makeId, setMakeId] = useState<number | null>(initialMakeId);
  const shown = makeId ? rows.filter((r) => r.makeId === makeId) : rows;

  return (
    <CrudTable<Row>
      title="Models"
      subtitle="Car models and the years they were sold."
      noun="Model"
      rows={shown}
      columns={[
        { label: "Manufacturer", render: (r) => r.makeName },
        { label: "Model", render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
        { label: "Years", render: (r) => `${r.yearFrom} – ${r.yearTo}` },
      ]}
      fields={[
        { name: "makeId", label: "Manufacturer", type: "select", options: makes, required: true },
        { name: "name", label: "Model", placeholder: "e.g. CX-5", required: true },
        { name: "yearFrom", label: "From year", type: "number", required: true },
        { name: "yearTo", label: "To year", type: "number", required: true },
      ]}
      emptyValues={{ makeId: makeId ? String(makeId) : "", name: "", yearFrom: "2005", yearTo: "2026" }}
      toValues={(r) => ({
        makeId: String(r.makeId),
        name: r.name,
        yearFrom: String(r.yearFrom),
        yearTo: String(r.yearTo),
      })}
      searchText={(r) => `${r.makeName} ${r.name} ${r.yearFrom} ${r.yearTo}`}
      create={{
        url: "/api/cars",
        body: (v) => ({
          kind: "model",
          name: v.name,
          makeId: Number(v.makeId),
          yearFrom: Number(v.yearFrom),
          yearTo: Number(v.yearTo),
        }),
      }}
      update={{
        url: (id) => `/api/models/${id}`,
        body: (v) => ({
          name: v.name,
          makeId: Number(v.makeId),
          yearFrom: Number(v.yearFrom),
          yearTo: Number(v.yearTo),
        }),
      }}
      deleteUrl={(id) => `/api/models/${id}`}
      toolbar={
        <select
          value={makeId ?? ""}
          onChange={(e) => setMakeId(e.target.value ? Number(e.target.value) : null)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All manufacturers</option>
          {makes.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      }
    />
  );
}
