import { NextRequest, NextResponse } from "next/server";
import { db, schema } from "@/db";
import { and, desc, eq, inArray } from "drizzle-orm";
import {
  answerCallbackQuery,
  sendMessage,
  type TelegramUpdate,
} from "@/lib/telegram";
import { parsePriceSen } from "@/lib/price";

export const dynamic = "force-dynamic";

// Telegram webhook: rejects calls without the shared secret, always returns
// 200 quickly for valid calls so Telegram does not retry.
export async function POST(request: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const header = request.headers.get("X-Telegram-Bot-Api-Secret-Token");

  if (!secret || header !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let update: TelegramUpdate;
  try {
    update = await request.json();
  } catch {
    // malformed body: nothing to do, but acknowledge so Telegram stops retrying
    return NextResponse.json({ ok: true });
  }

  try {
    await handleUpdate(update);
  } catch (e) {
    // log but still return 200: a 500 would make Telegram hammer the webhook
    console.error("telegram webhook error:", e);
  }

  return NextResponse.json({ ok: true });
}

async function handleUpdate(update: TelegramUpdate) {
  if (update.callback_query) {
    await handleCallbackQuery(update.callback_query);
    return;
  }
  if (update.message?.text) {
    await handleMessage(update.message);
  }
}

// ---------- shop joining (/start <JOIN_CODE>) ----------

async function handleMessage(message: NonNullable<TelegramUpdate["message"]>) {
  const chatId = message.chat.id;
  const text = message.text?.trim() ?? "";

  const startMatch = text.match(/^\/start\s+(\S+)$/);
  if (startMatch) {
    await handleStart(chatId, startMatch[1]);
    return;
  }

  const shop = await findShopByChatId(chatId);
  if (!shop) {
    await sendMessage(
      chatId,
      "Sorry, this bot is for PartsPantas partner shops only. If you are a partner shop, please use your personal join link."
    );
    return;
  }

  await handleShopReply(shop, message);
}

async function handleStart(chatId: number, joinCode: string) {
  const [shop] = await db
    .select()
    .from(schema.shops)
    .where(eq(schema.shops.joinCode, joinCode));

  if (!shop) {
    await sendMessage(
      chatId,
      "Sorry, this join link is not valid. Please ask PartsPantas for a new link."
    );
    return;
  }

  if (shop.telegramChatId !== chatId) {
    await db
      .update(schema.shops)
      .set({ telegramChatId: chatId })
      .where(eq(schema.shops.id, shop.id));
  }
  await sendMessage(chatId, `Terima kasih! ${shop.name} is now connected.`);
}

// ---------- shop replies ----------

async function handleShopReply(
  shop: typeof schema.shops.$inferSelect,
  message: NonNullable<TelegramUpdate["message"]>
) {
  const text = message.text ?? "";
  const replyTo = message.reply_to_message?.message_id;

  const request = await findRequestForReply(shop.id, replyTo);
  if (!request) {
    await sendMessage(
      shop.telegramChatId!,
      "Noted, terima kasih. But I could not match this to an open request — please use Reply on the request message, or wait for a new request."
    );
    return;
  }

  await db.insert(schema.messages).values({
    requestId: request.id,
    shopId: shop.id,
    direction: "in",
    text,
    telegramMessageId: message.message_id,
    createdAt: new Date(),
  });

  const priceSen = parsePriceSen(text);
  if (priceSen !== null) {
    await db.insert(schema.quotes).values({
      requestId: request.id,
      shopId: shop.id,
      priceSen,
      rawText: text,
      createdAt: new Date(),
    });
    await db
      .update(schema.requestShops)
      .set({ status: "quoted" })
      .where(
        and(
          eq(schema.requestShops.requestId, request.id),
          eq(schema.requestShops.shopId, shop.id)
        )
      );
  }
}

// Match a reply to a request: prefer an explicit Telegram Reply (match the
// replied-to message id), otherwise the shop's latest open request.
async function findRequestForReply(
  shopId: number,
  replyToMessageId: number | undefined
) {
  if (replyToMessageId) {
    // match against the original request message we sent
    const [rs] = await db
      .select()
      .from(schema.requestShops)
      .where(
        and(
          eq(schema.requestShops.shopId, shopId),
          eq(schema.requestShops.telegramMessageId, replyToMessageId)
        )
      );
    if (rs) {
      const [req] = await db
        .select()
        .from(schema.requests)
        .where(eq(schema.requests.id, rs.requestId));
      return req;
    }
    // fallback: any out message we sent in a relay thread
    const [msg] = await db
      .select()
      .from(schema.messages)
      .where(
        and(
          eq(schema.messages.shopId, shopId),
          eq(schema.messages.telegramMessageId, replyToMessageId),
          eq(schema.messages.direction, "out")
        )
      );
    if (msg) {
      const [req] = await db
        .select()
        .from(schema.requests)
        .where(eq(schema.requests.id, msg.requestId));
      return req;
    }
    return null;
  }

  // no Reply used: this shop's latest open request that involved them
  const shopRequests = await db
    .select({ requestId: schema.requestShops.requestId })
    .from(schema.requestShops)
    .where(eq(schema.requestShops.shopId, shopId));
  const requestIds = shopRequests.map((r) => r.requestId);
  if (requestIds.length === 0) return null;

  const [req] = await db
    .select()
    .from(schema.requests)
    .where(
      and(
        inArray(schema.requests.id, requestIds),
        eq(schema.requests.status, "open")
      )
    )
    .orderBy(desc(schema.requests.id))
    .limit(1);
  return req ?? null;
}

// ---------- no stock callback ----------

async function handleCallbackQuery(
  callback: NonNullable<TelegramUpdate["callback_query"]>
) {
  const data = callback.data ?? "";
  const nostockMatch = data.match(/^nostock:(\d+)$/);
  if (!nostockMatch) {
    await answerCallbackQuery(callback.id, "Noted.");
    return;
  }

  const requestId = Number(nostockMatch[1]);
  const shop = await findShopByChatId(callback.from.id);

  await answerCallbackQuery(callback.id);

  if (!shop) return;

  await db
    .update(schema.requestShops)
    .set({ status: "no_stock" })
    .where(
      and(
        eq(schema.requestShops.requestId, requestId),
        eq(schema.requestShops.shopId, shop.id)
      )
    );
  await sendMessage(shop.telegramChatId!, "Noted, terima kasih.");
}

async function findShopByChatId(chatId: number) {
  const [shop] = await db
    .select()
    .from(schema.shops)
    .where(eq(schema.shops.telegramChatId, chatId));
  return shop ?? null;
}
