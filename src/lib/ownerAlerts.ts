import { getSettings } from "@/lib/settings";
import { renderMessage } from "@/lib/templateStore";
import { sendMessage } from "@/lib/telegram";
import type { TemplateKey } from "@/lib/templates";

type Kind = "shop_reply" | "order";

export function requestLink(requestId: number) {
  const appUrl = process.env.APP_URL?.replace(/\/$/, "");
  return appUrl ? `${appUrl}/requests/${requestId}` : "";
}

// Sends an alert to the owner's Telegram chat if one is connected and that
// kind of alert is switched on (both default to on). Never throws: an alert
// failing must not break the shop flow.
export async function alertOwner(
  kind: Kind,
  key: TemplateKey,
  vars: Record<string, string | null | undefined>
) {
  try {
    const s = await getSettings(["owner_chat_id", "alert_shop_reply", "alert_order"]);
    if (!s.owner_chat_id) return;
    const enabled = kind === "order" ? s.alert_order : s.alert_shop_reply;
    if (enabled === "0") return;
    await sendMessage(Number(s.owner_chat_id), await renderMessage(key, vars));
  } catch (e) {
    console.error("owner alert failed:", e);
  }
}
