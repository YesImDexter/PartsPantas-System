"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "@/components/Modal";

export default function CleanSeedButton({ target }: { target: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function close() {
    if (busy) return;
    setOpen(false);
    setTyped("");
    setError(null);
  }

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/settings/db-reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: typed }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Reset failed");
      return;
    }
    setOpen(false);
    setTyped("");
    setDone(true);
    router.refresh();
  }

  return (
    <div className="shrink-0 text-right">
      <button
        onClick={() => {
          setDone(false);
          setOpen(true);
        }}
        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
      >
        Clean seed…
      </button>
      {done && <p className="mt-2 text-sm text-green-700">Done. Sample data restored.</p>}

      {open && (
        <Modal title="Delete all data and re-seed?" onClose={close}>
          <form onSubmit={run} className="space-y-4 text-left">
            <p className="text-sm text-slate-600">
              This permanently deletes everything in{" "}
              <span className="font-medium text-slate-900">{target}</span> and adds the sample
              cars, parts, categories and shops again. It can&apos;t be undone.
            </p>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">
                Type <span className="font-mono font-semibold">RESET</span> to confirm
              </span>
              <input
                autoFocus
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder="RESET"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-100"
              />
            </label>
            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={close}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || typed !== "RESET"}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busy ? "Resetting…" : "Delete everything and re-seed"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
