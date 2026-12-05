"use client";

import { useRef, useState } from "react";
import Nav from "@/components/Nav";
import {
  PLACEHOLDER_HELP,
  SAMPLE_VALUES,
  TEMPLATE_DEFS,
  renderTemplate,
  type TemplateKey,
} from "@/lib/templates";

type Item = { key: TemplateKey; body: string; custom: boolean };

export default function TemplatesClient({ initial }: { initial: Item[] }) {
  const [items, setItems] = useState(initial);
  const [selected, setSelected] = useState<TemplateKey>(initial[0].key);
  const [draft, setDraft] = useState(initial[0].body);
  const [optionalFilled, setOptionalFilled] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const def = TEMPLATE_DEFS.find((d) => d.key === selected)!;
  const item = items.find((i) => i.key === selected)!;
  const dirty = draft !== item.body;

  function select(key: TemplateKey) {
    if (dirty && !confirm("Discard unsaved changes?")) return;
    setSelected(key);
    setDraft(items.find((i) => i.key === key)!.body);
    setStatus(null);
  }

  // Insert text at the cursor (or wrap the selection, for optional blocks).
  function insert(before: string, after = "") {
    const el = textareaRef.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    const next = draft.slice(0, a) + before + draft.slice(a, b) + after + draft.slice(b);
    setDraft(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = b + before.length + after.length;
      el.setSelectionRange(pos, pos);
    });
  }

  async function save() {
    setBusy(true);
    setStatus(null);
    const res = await fetch(`/api/templates/${selected}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: draft }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setStatus({ ok: false, text: data.error ?? "Could not save" });
      return;
    }
    const body = draft.trim();
    setDraft(body);
    setItems((all) => all.map((i) => (i.key === selected ? { ...i, body, custom: true } : i)));
    setStatus({ ok: true, text: "Saved. The bot uses this from now on." });
  }

  async function reset() {
    if (!confirm("Reset this message to the default wording?")) return;
    setBusy(true);
    setStatus(null);
    const res = await fetch(`/api/templates/${selected}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      setStatus({ ok: false, text: "Could not reset" });
      return;
    }
    setDraft(def.body);
    setItems((all) =>
      all.map((i) => (i.key === selected ? { ...i, body: def.body, custom: false } : i))
    );
    setStatus({ ok: true, text: "Back to the default wording." });
  }

  // Preview: with the toggle off, optional values (note, pickup) are empty
  // so you can see their [[blocks]] drop out.
  const previewValues = optionalFilled
    ? SAMPLE_VALUES
    : { ...SAMPLE_VALUES, note: "", pickup: "", pickup_date: "", pickup_time: "" };
  const preview = renderTemplate(draft, previewValues);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <Nav
        title="Message templates"
        subtitle="Edit what the Telegram bot says to shops. Changes apply to the next message sent."
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-[16rem_1fr]">
        <ul className="space-y-1">
          {TEMPLATE_DEFS.map((d) => {
            const it = items.find((i) => i.key === d.key)!;
            const active = d.key === selected;
            return (
              <li key={d.key}>
                <button
                  onClick={() => select(d.key)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
                    active
                      ? "bg-blue-50 font-medium text-blue-700"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    {d.label}
                    {it.custom && (
                      <span className="rounded-full bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-violet-700">
                        edited
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3">
              <h2 className="text-lg font-semibold text-slate-900">{def.label}</h2>
              <p className="text-sm text-slate-500">{def.description}</p>
            </div>

            {def.placeholders.length > 0 && (
              <div className="mb-3">
                <p className="mb-1.5 text-xs font-medium text-slate-500">
                  Click to insert at the cursor
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {def.placeholders.map((p) => (
                    <button
                      key={p}
                      type="button"
                      title={PLACEHOLDER_HELP[p]}
                      onClick={() => insert(`{${p}}`)}
                      className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 font-mono text-xs text-blue-700 hover:bg-blue-100"
                    >
                      {`{${p}}`}
                    </button>
                  ))}
                  <button
                    type="button"
                    title="Wrap the selected text: it's left out when a value inside is empty"
                    onClick={() => insert("[[", "]]")}
                    className="rounded-md border border-violet-200 bg-violet-50 px-2 py-1 font-mono text-xs text-violet-700 hover:bg-violet-100"
                  >
                    [[ optional ]]
                  </button>
                </div>
              </div>
            )}

            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={6}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm leading-relaxed focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <p className="mt-1 text-xs text-slate-500">
              Text inside <code className="font-mono">[[ ]]</code> is only sent when every
              placeholder in it has a value, e.g. a pickup line when no pickup time was chosen.
            </p>

            <div className="mt-4 flex items-center justify-between">
              <button
                onClick={reset}
                disabled={busy || (!item.custom && !dirty)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Reset to default
              </button>
              <div className="flex items-center gap-3">
                {status && (
                  <span className={`text-sm ${status.ok ? "text-green-700" : "text-red-600"}`}>
                    {status.text}
                  </span>
                )}
                {dirty && (
                  <button
                    onClick={() => setDraft(item.body)}
                    className="text-sm font-medium text-slate-500 hover:text-slate-700"
                  >
                    Undo changes
                  </button>
                )}
                <button
                  onClick={save}
                  disabled={busy || !dirty || !draft.trim()}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {busy ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Preview
              </h3>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={optionalFilled}
                  onChange={(e) => setOptionalFilled(e.target.checked)}
                  className="h-4 w-4"
                />
                Fill optional values (note, pickup)
              </label>
            </div>
            <div className="rounded-xl bg-[#e6ebee] p-4">
              <div className="max-w-md whitespace-pre-wrap rounded-2xl rounded-tl-sm bg-white px-4 py-2.5 text-sm text-slate-900 shadow-sm">
                {preview || <span className="text-slate-400">(empty)</span>}
              </div>
              {selected === "request" && (
                <div className="mt-1.5 max-w-md rounded-lg bg-white/70 px-4 py-2 text-center text-sm font-medium text-sky-700">
                  {renderTemplate(
                    items.find((i) => i.key === "no_stock_button")!.body,
                    SAMPLE_VALUES
                  )}
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-500">Uses sample data: {SAMPLE_VALUES.car}{" "}
              {SAMPLE_VALUES.model} {SAMPLE_VALUES.year}, {SAMPLE_VALUES.part}, {SAMPLE_VALUES.shop}.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
