"use client";

import CrudTable from "@/components/CrudTable";

type Row = { id: number; name: string; partCount: number; shopCount: number };

export default function CategoriesClient({ rows }: { rows: Row[] }) {
  return (
    <CrudTable<Row>
      title="Categories"
      subtitle="Each shop picks the categories it sells; requests go to matching shops."
      noun="Category"
      rows={rows}
      columns={[
        { label: "Category", render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
        { label: "Parts", render: (r) => r.partCount },
        { label: "Shops", render: (r) => r.shopCount },
      ]}
      fields={[{ name: "name", label: "Category", placeholder: "e.g. Suspension", required: true }]}
      emptyValues={{ name: "" }}
      toValues={(r) => ({ name: r.name })}
      searchText={(r) => r.name}
      create={{ url: "/api/categories", body: (v) => ({ name: v.name }) }}
      update={{ url: (id) => `/api/categories/${id}`, body: (v) => ({ name: v.name }) }}
      deleteUrl={(id) => `/api/categories/${id}`}
    />
  );
}
