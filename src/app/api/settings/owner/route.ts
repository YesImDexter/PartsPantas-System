import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSettings, setSetting } from "@/lib/settings";
import { safeTelegramError, sendMessage } from "@/lib/telegram";
import { botStartLinks } from "@/lib/telegramLinks";

type Body =
  | { action: "link" }
  | { action: "disconnect" }
  | { action: "test" }
  | { action: "save"; phone?: string; alertShopReply?: boolean; alertOrder?: boolean };

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  switch (body.action) {
    case "link": {
      const username = process.env.TELEGRAM_BOT_USERNAME;
      if (!username) {
        return NextResponse.json({ error: "TELEGRAM_BOT_USERNAME is not set" }, { status: 400 });
      }
      // New one-time code each time; the webhook clears it once used.
      const code = crypto.randomBytes(8).toString("hex");
      await setSetting("owner_link_code", code);
      const links = botStartLinks(username, `owner_${code}`);
      return NextResponse.json({ link: links.web, appLink: links.app });
    }
    case "disconnect": {
      await setSetting("owner_chat_id", null);
      await setSetting("owner_name", null);
      await setSetting("owner_link_code", null);
      return NextResponse.json({ ok: true });
    }
    case "test": {
      const { owner_chat_id } = await getSettings(["owner_chat_id"]);
      if (!owner_chat_id) {
        return NextResponse.json({ error: "No owner connected yet" }, { status: 400 });
      }
      try {
        await sendMessage(
          Number(owner_chat_id),
          "🔔 Test alert from PartsPantas. Alerts are working."
        );
        return NextResponse.json({ ok: true });
      } catch (e) {
        return NextResponse.json({ error: safeTelegramError(e) }, { status: 502 });
      }
    }
    case "save": {
      if (body.phone !== undefined) await setSetting("owner_phone", body.phone.trim() || null);
      if (body.alertShopReply !== undefined) {
        await setSetting("alert_shop_reply", body.alertShopReply ? "1" : "0");
      }
      if (body.alertOrder !== undefined) {
        await setSetting("alert_order", body.alertOrder ? "1" : "0");
      }
      return NextResponse.json({ ok: true });
    }
    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
}
