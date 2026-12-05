"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";

type Props = {
  ownerName: string | null;
  phone: string;
  alertShopReply: boolean;
  alertOrder: boolean;
  hasBot: boolean;
};

async function post(body: Record<string, unknown>) {
  const res = await fetch("/api/settings/owner", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export default function OwnerAlerts(props: Props) {
  const router = useRouter();
  const [link, setLink] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [phone, setPhone] = useState(props.phone);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function run(body: Record<string, unknown>, okText?: string) {
    setBusy(true);
    setMsg(null);
    const { ok, data } = await post(body);
    setBusy(false);
    if (!ok) setMsg({ ok: false, text: data.error ?? "Something went wrong" });
    else if (okText) setMsg({ ok: true, text: okText });
    return ok ? data : null;
  }

  async function makeLink() {
    const data = await run({ action: "link" });
    if (data?.link) {
      setLink(data.link);
      // QR opens the Telegram app directly; the web link below is the backup
      setQr(await QRCode.toDataURL(data.appLink ?? data.link, { width: 200, margin: 1 }));
    }
  }

  async function toggle(key: "alertShopReply" | "alertOrder", value: boolean) {
    await run({ action: "save", [key]: value }, "Saved.");
    router.refresh();
  }

  return (
    <section className="md:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Owner alerts
      </h2>
      <p className="mb-4 text-sm text-slate-600">
        The owner gets a Telegram message from the bot when a shop replies (price, chat or no
        stock) and when an order is confirmed.
      </p>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          {props.ownerName ? (
            <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-4 py-3">
              <div>
                <p className="text-xs font-medium uppercase text-green-700">Connected</p>
                <p className="font-medium text-slate-900">{props.ownerName}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => run({ action: "test" }, "Test alert sent. Check Telegram.")}
                  disabled={busy}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Send test alert
                </button>
                <button
                  onClick={async () => {
                    if (!confirm("Stop sending alerts to this Telegram account?")) return;
                    await run({ action: "disconnect" });
                    router.refresh();
                  }}
                  disabled={busy}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-white disabled:opacity-50"
                >
                  Disconnect
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm font-medium text-amber-800">No owner connected</p>
              <p className="mt-1 text-xs text-amber-700">
                Telegram bots can&apos;t message a phone number directly. The owner opens the
                link below (or scans the QR) on their phone and presses Start once.
              </p>
            </div>
          )}

          <div className="mt-4">
            <button
              onClick={makeLink}
              disabled={busy || !props.hasBot}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {props.ownerName ? "Connect a different owner" : "Create owner link"}
            </button>
            {!props.hasBot && (
              <p className="mt-1 text-xs text-slate-500">Set TELEGRAM_BOT_USERNAME first.</p>
            )}
          </div>

          {link && (
            <div className="mt-3 flex items-start gap-4 rounded-lg bg-slate-50 p-3">
              {qr && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={qr} alt="Owner link QR code" width={120} height={120} className="rounded" />
              )}
              <div className="min-w-0 flex-1 text-sm">
                <p className="mb-1 text-xs text-slate-500">
                  One-time link. Scan the QR with the owner&apos;s phone to open Telegram, or
                  send them this link if the QR doesn&apos;t open it. Then refresh this page.
                </p>
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block break-all font-medium text-blue-600"
                >
                  {link}
                </a>
                <button
                  onClick={() => navigator.clipboard.writeText(link)}
                  className="mt-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Copy link
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Owner phone <span className="font-normal text-slate-400">(for your records)</span>
            </span>
            <div className="flex gap-2">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 012-345 6789"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                onClick={() => run({ action: "save", phone }, "Saved.")}
                disabled={busy || phone === props.phone}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </label>

          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Send alerts when</p>
            <label className="flex items-center gap-2 py-1 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={props.alertShopReply}
                onChange={(e) => toggle("alertShopReply", e.target.checked)}
                disabled={busy}
                className="h-4 w-4"
              />
              A shop replies (price, message or no stock)
            </label>
            <label className="flex items-center gap-2 py-1 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={props.alertOrder}
                onChange={(e) => toggle("alertOrder", e.target.checked)}
                disabled={busy}
                className="h-4 w-4"
              />
              An order is confirmed
            </label>
            <p className="mt-1 text-xs text-slate-500">
              Edit the wording under Message templates.
            </p>
          </div>

          {msg && (
            <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>
          )}
        </div>
      </div>
    </section>
  );
}
