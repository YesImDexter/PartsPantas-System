import { db, schema } from "@/db";
import Nav from "@/components/Nav";
import {
  getMe,
  getWebhookInfo,
  safeTelegramError,
  type BotInfo,
  type WebhookInfo,
} from "@/lib/telegram";
import WebhookActions from "./WebhookActions";
import OwnerAlerts from "./OwnerAlerts";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

type Attempt<T> = { value?: T; error?: string };

async function attempt<T>(fn: () => Promise<T>): Promise<Attempt<T>> {
  try {
    return { value: await fn() };
  } catch (e) {
    return { error: safeTelegramError(e) };
  }
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-2.5 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="min-w-0 break-all text-right font-medium text-slate-900">{children}</span>
    </div>
  );
}

function Badge({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        ok ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-green-500" : "bg-amber-500"}`} />
      {children}
    </span>
  );
}

export default async function TelegramPage() {
  const hasToken = Boolean(process.env.TELEGRAM_BOT_TOKEN);
  const appUrl = process.env.APP_URL?.replace(/\/$/, "") ?? "";
  const expectedUrl = appUrl ? `${appUrl}/api/telegram` : "";

  const noToken = { error: "TELEGRAM_BOT_TOKEN is not set" };
  const [bot, webhook, shops]: [Attempt<BotInfo>, Attempt<WebhookInfo>, (typeof schema.shops.$inferSelect)[]] = await Promise.all([
    hasToken ? attempt(getMe) : noToken,
    hasToken ? attempt(getWebhookInfo) : noToken,
    db.select().from(schema.shops),
  ]);

  const owner = await getSettings([
    "owner_chat_id",
    "owner_name",
    "owner_phone",
    "alert_shop_reply",
    "alert_order",
  ]);

  const username = bot.value?.username ?? process.env.TELEGRAM_BOT_USERNAME ?? "";
  const wh = webhook.value;
  const webhookOk = Boolean(wh?.url) && wh?.url === expectedUrl;
  const connected = shops.filter((s) => s.telegramChatId !== null).length;

  // Only whether each variable is set, never its value.
  const envVars = [
    "TELEGRAM_BOT_TOKEN",
    "TELEGRAM_BOT_USERNAME",
    "TELEGRAM_WEBHOOK_SECRET",
    "APP_URL",
  ].map((name) => ({ name, set: Boolean(process.env[name]) }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <Nav title="Telegram config" subtitle="The bot that sends requests to shops and reads their replies." />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <OwnerAlerts
          ownerName={owner.owner_chat_id ? (owner.owner_name ?? "Owner") : null}
          phone={owner.owner_phone ?? ""}
          alertShopReply={owner.alert_shop_reply !== "0"}
          alertOrder={owner.alert_order !== "0"}
          hasBot={Boolean(username)}
        />

        <Card title="Bot">
          <Row label="Status">
            {bot.value ? <Badge ok>Reachable</Badge> : <Badge ok={false}>{bot.error}</Badge>}
          </Row>
          <Row label="Name">{bot.value?.first_name ?? "–"}</Row>
          <Row label="Username">
            {username ? (
              <a
                href={`https://t.me/${username}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                @{username}
              </a>
            ) : (
              "–"
            )}
          </Row>
          <Row label="Shops connected">
            {connected} of {shops.length}
          </Row>
        </Card>

        <Card title="Webhook">
          <Row label="Status">
            {webhook.error ? (
              <Badge ok={false}>{webhook.error}</Badge>
            ) : webhookOk ? (
              <Badge ok>Set to this app</Badge>
            ) : wh?.url ? (
              <Badge ok={false}>Points somewhere else</Badge>
            ) : (
              <Badge ok={false}>Not set</Badge>
            )}
          </Row>
          <Row label="Current URL">{wh?.url || "–"}</Row>
          <Row label="Expected URL">{expectedUrl || "Set APP_URL"}</Row>
          <Row label="Pending updates">{wh?.pending_update_count ?? "–"}</Row>
          {wh?.last_error_message && (
            <Row label="Last error">
              <span className="text-red-600">
                {wh.last_error_message}
                {wh.last_error_date &&
                  ` (${new Date(wh.last_error_date * 1000).toLocaleString("en-MY")})`}
              </span>
            </Row>
          )}
          <WebhookActions canSet={hasToken && appUrl.startsWith("https://")} hasWebhook={Boolean(wh?.url)} />
          {appUrl && !appUrl.startsWith("https://") && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
              APP_URL is not https, so Telegram can&apos;t reach it. Deploy the app (or use a tunnel)
              and set APP_URL to the public address.
            </p>
          )}
        </Card>

        <Card title="Environment">
          {envVars.map((v) => (
            <Row key={v.name} label={v.name}>
              <Badge ok={v.set}>{v.set ? "Set" : "Missing"}</Badge>
            </Row>
          ))}
          <p className="mt-3 text-xs text-slate-500">
            Values live in your .env file and are never shown here.
          </p>
        </Card>

        <Card title="Connecting shops">
          <p className="text-sm text-slate-600">
            Each shop joins by opening its own link and pressing Start in Telegram. Open{" "}
            <a href="/shops" className="font-medium text-blue-600 hover:underline">
              Shops
            </a>{" "}
            and click <span className="font-medium">Join link</span> on a shop to get its link and
            QR code.
          </p>
        </Card>
      </div>
    </main>
  );
}
