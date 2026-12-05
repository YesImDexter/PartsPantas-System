"use client";

import Link from "next/link";
import CrudTable from "@/components/CrudTable";

type Row = { id: number; name: string; modelCount: number };

export default function ManufacturersClient({ rows }: { rows: Row[] }) {
  return (
    <CrudTable<Row>
      title="Manufacturers"
      subtitle="Car manufacturers shown in the new request form."
      noun="Manufacturer"
      rows={rows}
      columns={[
        { label: "Manufacturer", render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
        {
          label: "Models",
          render: (r) => (
            <Link
              href={`/models?make=${r.id}`}
              onClick={(e) => e.stopPropagation()}
              className="text-blue-600 hover:underline"
            >
              {r.modelCount} model{r.modelCount === 1 ? "" : "s"}
            </Link>
          ),
        },
      ]}
      fields={[{ name: "name", label: "Manufacturer", placeholder: "e.g. Mazda", required: true }]}
      emptyValues={{ name: "" }}
      toValues={(r) => ({ name: r.name })}
      searchText={(r) => r.name}
      create={{ url: "/api/cars", body: (v) => ({ kind: "make", name: v.name }) }}
      update={{ url: (id) => `/api/makes/${id}`, body: (v) => ({ name: v.name }) }}
      deleteUrl={(id) => `/api/makes/${id}`}
    />
  );
}
