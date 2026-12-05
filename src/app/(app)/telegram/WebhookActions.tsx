"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function WebhookActions({
  canSet,
  hasWebhook,
}: {
  canSet: boolean;
  hasWebhook: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function run(action: "set" | "delete") {
    if (action === "delete" && !confirm("Remove the webhook? The bot will stop receiving shop replies.")) {
      return;
    }
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/settings/telegram-webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMessage(
      res.ok
        ? { ok: true, text: action === "set" ? "Webhook set." : "Webhook removed." }
        : { ok: false, text: data.error ?? "Something went wrong" }
    );
    router.refresh();
  }

  return (
    <div className="mt-4">
      <div className="flex gap-2">
        <button
          onClick={() => run("set")}
          disabled={busy || !canSet}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {hasWebhook ? "Reset webhook" : "Set webhook"}
        </button>
        {hasWebhook && (
          <button
            onClick={() => run("delete")}
            disabled={busy}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Remove
          </button>
        )}
      </div>
      {message && (
        <p
          className={`mt-2 text-sm ${message.ok ? "text-green-700" : "text-red-600"}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
