import { NextRequest, NextResponse } from "next/server";
import { deleteWebhook, safeTelegramError, setWebhook } from "@/lib/telegram";

// Lives under /api/settings (not /api/telegram) so the login middleware
// still protects it; /api/telegram/* is public for Telegram's webhook calls.
export async function POST(request: NextRequest) {
  const { action } = (await request.json().catch(() => ({}))) as { action?: string };

  try {
    if (action === "delete") {
      await deleteWebhook();
      return NextResponse.json({ ok: true });
    }

    const appUrl = process.env.APP_URL?.replace(/\/$/, "");
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (!appUrl) return NextResponse.json({ error: "APP_URL is not set" }, { status: 400 });
    if (!secret) {
      return NextResponse.json({ error: "TELEGRAM_WEBHOOK_SECRET is not set" }, { status: 400 });
    }
    if (!appUrl.startsWith("https://")) {
      return NextResponse.json(
        { error: "Telegram needs a public https APP_URL. Deploy first or use a tunnel." },
        { status: 400 }
      );
    }
    await setWebhook(`${appUrl}/api/telegram`, secret);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: safeTelegramError(e) }, { status: 502 });
  }
}
