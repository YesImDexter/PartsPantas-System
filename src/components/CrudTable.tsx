"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Nav from "@/components/Nav";
import Modal from "@/components/Modal";

export type FormValues = Record<string, string | boolean | number[]>;

export type Field = {
  name: string;
  label: string;
  type?: "text" | "number" | "tel" | "select" | "multi" | "checkbox";
  options?: { value: number; label: string }[];
  placeholder?: string;
  required?: boolean;
};

export type Column<Row> = {
  label: string;
  render: (row: Row) => React.ReactNode;
  className?: string;
};

type Props<Row extends { id: number }> = {
  title: string;
  subtitle?: string;
  noun: string;
  rows: Row[];
  columns: Column<Row>[];
  fields: Field[];
  emptyValues: FormValues;
  toValues: (row: Row) => FormValues;
  searchText: (row: Row) => string;
  create: { url: string; body: (v: FormValues) => unknown };
  update: { url: (id: number) => string; body: (v: FormValues) => unknown };
  deleteUrl: (id: number) => string;
  rowActions?: (row: Row) => React.ReactNode;
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
};

async function send(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.ok) return null;
  const data = await res.json().catch(() => ({}));
  return (data.error as string) ?? `Request failed (${res.status})`;
}

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";

export default function CrudTable<Row extends { id: number }>(props: Props<Row>) {
  const { rows, columns, fields, noun } = props;
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // null = closed, "new" = add form, number = editing that row id
  const [editing, setEditing] = useState<"new" | number | null>(null);
  const [values, setValues] = useState<FormValues>(props.emptyValues);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => props.searchText(r).toLowerCase().includes(q));
  }, [rows, query, props]);

  function openNew() {
    setValues(props.emptyValues);
    setFormError(null);
    setEditing("new");
  }

  function openEdit(row: Row) {
    setValues(props.toValues(row));
    setFormError(null);
    setEditing(row.id);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (editing === null) return;
    setBusy(true);
    setFormError(null);
    const err =
      editing === "new"
        ? await send(props.create.url, "POST", props.create.body(values))
        : await send(props.update.url(editing), "PATCH", props.update.body(values));
    setBusy(false);
    if (err) {
      setFormError(err);
      return;
    }
    setEditing(null);
    router.refresh();
  }

  async function remove(row: Row, label: string) {
    if (!confirm(`Delete ${noun.toLowerCase()} "${label}"? This can't be undone.`)) return;
    setError(null);
    setBusy(true);
    const err = await send(props.deleteUrl(row.id), "DELETE");
    setBusy(false);
    if (err) setError(err);
    else router.refresh();
  }

  function setField(name: string, v: FormValues[string]) {
    setValues((prev) => ({ ...prev, [name]: v }));
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <Nav
        title={props.title}
        subtitle={props.subtitle}
        actions={
          <button
            onClick={openNew}
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            + Add {noun.toLowerCase()}
          </button>
        }
      />

      {error && (
        <div className="mb-4 flex items-start justify-between rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-4 font-medium">
            Dismiss
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${props.title.toLowerCase()}…`}
            className={`${inputClass} w-full sm:max-w-xs`}
          />
          {props.toolbar}
          <span className="flex-1" />
          <span className="text-sm text-slate-500">
            {filtered.length === rows.length
              ? `${rows.length} total`
              : `${filtered.length} of ${rows.length}`}
          </span>
        </div>
        <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              {columns.map((c) => (
                <th key={c.label} className={`px-4 py-3 ${c.className ?? ""}`}>
                  {c.label}
                </th>
              ))}
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  {rows.length === 0
                    ? `No ${props.title.toLowerCase()} yet. Add the first one.`
                    : "Nothing matches your search."}
                </td>
              </tr>
            )}
            {filtered.map((row) => (
              <tr
                key={row.id}
                tabIndex={0}
                title={`Edit ${noun.toLowerCase()}`}
                onClick={() => openEdit(row)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.target === e.currentTarget) openEdit(row);
                }}
                className="cursor-pointer hover:bg-blue-50/60 focus:bg-blue-50/60 focus:outline-none"
              >
                {columns.map((c) => (
                  <td key={c.label} className={`px-4 py-3 ${c.className ?? ""}`}>
                    {c.render(row)}
                  </td>
                ))}
                <td
                  className="whitespace-nowrap px-4 py-3 text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex justify-end gap-1">
                    {props.rowActions?.(row)}
                    <button
                      onClick={() => openEdit(row)}
                      className="rounded-md px-2.5 py-1 font-medium text-blue-600 hover:bg-blue-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() =>
                        remove(row, String(props.toValues(row).name ?? row.id))
                      }
                      disabled={busy}
                      className="rounded-md px-2.5 py-1 font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>

        {/* phones: one card per row, main field first, big action buttons */}
        <ul className="divide-y divide-slate-100 md:hidden">
          {filtered.length === 0 && (
            <li className="px-4 py-10 text-center text-slate-500">
              {rows.length === 0
                ? `No ${props.title.toLowerCase()} yet. Add the first one.`
                : "Nothing matches your search."}
            </li>
          )}
          {filtered.map((row) => (
            <li key={row.id} className="p-4">
              <button
                type="button"
                onClick={() => openEdit(row)}
                className="block w-full min-w-0 text-left"
              >
                {columns.length > 0 && (
                  <span className="block truncate font-semibold text-slate-900">
                    {columns[0].render(row)}
                  </span>
                )}
                <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  {columns.slice(1).map((c) => (
                    <div key={c.label} className="min-w-0">
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        {c.label}
                      </dt>
                      <dd className="truncate text-slate-800">{c.render(row)}</dd>
                    </div>
                  ))}
                </dl>
              </button>
              <div className="mt-3 flex gap-2" onClick={(e) => e.stopPropagation()}>
                {props.rowActions?.(row)}
                <button
                  onClick={() => openEdit(row)}
                  className="min-h-[44px] flex-1 rounded-lg border border-slate-300 text-sm font-medium text-blue-600 hover:bg-blue-50"
                >
                  Edit
                </button>
                <button
                  onClick={() => remove(row, String(props.toValues(row).name ?? row.id))}
                  disabled={busy}
                  className="min-h-[44px] flex-1 rounded-lg border border-red-200 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {props.footer}

      {editing !== null && (
        <Modal
          title={editing === "new" ? `Add ${noun.toLowerCase()}` : `Edit ${noun.toLowerCase()}`}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={submit} className="space-y-4">
            {fields.map((f) => (
              <FieldInput
                key={f.name}
                field={f}
                value={values[f.name]}
                onChange={(v) => setField(f.name, v)}
              />
            ))}
            {formError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </p>
            )}
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {busy ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: Field;
  value: FormValues[string] | undefined;
  onChange: (v: FormValues[string]) => void;
}) {
  const type = field.type ?? "text";

  if (type === "checkbox") {
    return (
      <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4"
        />
        {field.label}
      </label>
    );
  }

  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{field.label}</span>
      {type === "select" ? (
        <select
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
          required={field.required}
          className={inputClass}
        >
          <option value="">Choose…</option>
          {field.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : type === "multi" ? (
        <div className="flex flex-wrap gap-2">
          {field.options?.map((o) => {
            const list = (value as number[]) ?? [];
            const on = list.includes(o.value);
            return (
              <button
                type="button"
                key={o.value}
                onClick={() =>
                  onChange(on ? list.filter((x) => x !== o.value) : [...list, o.value])
                }
                className={`rounded-full border px-3 py-1 text-sm ${
                  on
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
                }`}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      ) : (
        <input
          type={type}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          required={field.required}
          className={inputClass}
        />
      )}
    </label>
  );
}
