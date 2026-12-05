"use client";

import { useState } from "react";
import CrudTable from "@/components/CrudTable";
import Modal from "@/components/Modal";
import ShopAvatar from "@/components/ShopAvatar";

export type ShopWithCategories = {
  id: number;
  name: string;
  phone: string | null;
  telegramChatId: number | null;
  joinCode: string;
  active: boolean;
  createdAt: string | null;
  categoryIds: number[];
  categoryNames: string[];
  image: string | null;
};

type Category = { id: number; name: string };

export default function ShopsClient({
  initialShops,
  categories,
  botUsername,
  joinLinks,
  qrCodes,
}: {
  initialShops: ShopWithCategories[];
  categories: Category[];
  botUsername: string;
  joinLinks: Record<string, string>;
  qrCodes: Record<string, string>;
}) {
  const [joinShop, setJoinShop] = useState<ShopWithCategories | null>(null);
  const [copied, setCopied] = useState(false);

  return (
    <>
      <CrudTable<ShopWithCategories>
        title="Shops"
        subtitle="Parts shops that receive your requests on Telegram."
        noun="Shop"
        rows={initialShops}
        columns={[
          {
            label: "Shop",
            render: (s) => (
              <div className="flex items-center gap-3">
                <ShopAvatar name={s.name} src={s.image} />
                <div>
                  <p className="font-medium text-slate-900">{s.name}</p>
                  {s.phone && <p className="text-xs text-slate-500">{s.phone}</p>}
                </div>
              </div>
            ),
          },
          {
            label: "Categories",
            render: (s) =>
              s.categoryNames.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {s.categoryNames.map((n) => (
                    <span
                      key={n}
                      className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {n}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-slate-400">none</span>
              ),
          },
          {
            label: "Telegram",
            render: (s) => (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  s.telegramChatId
                    ? "bg-green-50 text-green-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    s.telegramChatId ? "bg-green-500" : "bg-amber-500"
                  }`}
                />
                {s.telegramChatId ? "Connected" : "Not connected"}
              </span>
            ),
          },
          {
            label: "Status",
            render: (s) => (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  s.active ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-500"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${s.active ? "bg-green-500" : "bg-slate-400"}`}
                />
                {s.active ? "Active" : "Inactive"}
              </span>
            ),
          },
        ]}
        fields={[
          { name: "name", label: "Shop name", required: true },
          { name: "phone", label: "Phone (optional)", type: "tel" },
          {
            name: "categoryIds",
            label: "Categories",
            type: "multi",
            options: categories.map((c) => ({ value: c.id, label: c.name })),
          },
          { name: "active", label: "Active (receives new requests)", type: "checkbox" },
        ]}
        emptyValues={{ name: "", phone: "", categoryIds: [], active: true }}
        toValues={(s) => ({
          name: s.name,
          phone: s.phone ?? "",
          categoryIds: [...s.categoryIds],
          active: s.active,
        })}
        searchText={(s) => `${s.name} ${s.phone ?? ""} ${s.categoryNames.join(" ")}`}
        create={{
          url: "/api/shops",
          body: (v) => ({
            name: v.name,
            phone: v.phone,
            categoryIds: v.categoryIds,
            active: v.active,
          }),
        }}
        update={{
          url: (id) => `/api/shops/${id}`,
          body: (v) => ({
            name: v.name,
            phone: v.phone,
            categoryIds: v.categoryIds,
            active: v.active,
          }),
        }}
        deleteUrl={(id) => `/api/shops/${id}`}
        rowActions={(s) =>
          joinLinks[s.id] ? (
            <button
              onClick={() => {
                setCopied(false);
                setJoinShop(s);
              }}
              className="rounded-md px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-100"
            >
              Join link
            </button>
          ) : null
        }
        footer={
          !botUsername && (
            <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700">
              TELEGRAM_BOT_USERNAME is not set, so join links are hidden. Set it in
              your environment to enable them.
            </p>
          )
        }
      />

      {joinShop && joinLinks[joinShop.id] && (
        <Modal title={`Connect ${joinShop.name}`} onClose={() => setJoinShop(null)}>
          <p className="mb-4 text-sm text-slate-600">
            The shop scans the QR with their phone camera to open Telegram, then
            presses Start. If the QR doesn&apos;t open Telegram, send them the link
            below instead.
          </p>
          <div className="flex flex-col items-center gap-4">
            {qrCodes[joinShop.id] && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={qrCodes[joinShop.id]}
                alt={`QR code for ${joinShop.name}`}
                width={220}
                height={220}
                className="rounded-lg border border-slate-200"
              />
            )}
            <div className="flex w-full gap-2">
              <input
                readOnly
                value={joinLinks[joinShop.id]}
                className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700"
              />
              <button
                onClick={async () => {
                  await navigator.clipboard.writeText(joinLinks[joinShop.id]);
                  setCopied(true);
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
