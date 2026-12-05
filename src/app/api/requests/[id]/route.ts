import { NextRequest, NextResponse } from "next/server";
import { db, schema } from "@/db";
import { and, asc, eq } from "drizzle-orm";
import { sendMessage } from "@/lib/telegram";
import { formatPrice } from "@/lib/price";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const requestId = Number(id);
  if (!Number.isInteger(requestId)) {
    return NextResponse.json({ error: "Invalid request id" }, { status: 400 });
  }

  const [request] = await db
    .select()
    .from(schema.requests)
    .where(eq(schema.requests.id, requestId));
  if (!request) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  const [requestShops, quotes, messages, shops] = await Promise.all([
    db
      .select()
      .from(schema.requestShops)
      .where(eq(schema.requestShops.requestId, requestId!)),
    db
      .select()
      .from(schema.quotes)
      .where(eq(schema.quotes.requestId, requestId))
      .orderBy(asc(schema.quotes.priceSen)),
    db
      .select()
      .from(schema.messages)
      .where(eq(schema.messages.requestId, requestId!))
      .orderBy(asc(schema.messages.id)),
    db.select().from(schema.shops),
  ]);

  return NextResponse.json({
    request: serialize(request),
    requestShops: requestShops.map(serialize),
    quotes: quotes.map(serialize),
    messages: messages.map(serialize),
    shops: shops.map((s) => ({
      id: s.id,
      name: s.name,
      telegramChatId: s.telegramChatId,
    })),
  });
}

// relay chat: client types a message, we send it to the shop on Telegram
export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const requestId = Number(id);
  if (!Number.isInteger(requestId)) {
    return NextResponse.json({ error: "Invalid request id" }, { status: 400 });
  }

  let body: { shopId?: number; text?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const shopId = body.shopId;
  const text = body.text?.trim();
  if (!Number.isInteger(shopId) || !text) {
    return NextResponse.json(
      { error: "shopId and text are required" },
      { status: 400 }
    );
  }

  const [req] = await db
    .select()
    .from(schema.requests)
    .where(eq(schema.requests.id, requestId));
  if (!req) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  const [shop] = await db
    .select()
    .from(schema.shops)
    .where(eq(schema.shops.id, shopId!));
  if (!shop || shop.telegramChatId === null) {
    return NextResponse.json(
      { error: "Shop is not connected on Telegram" },
      { status: 400 }
    );
  }

  // reply to the original request message so the shop's answers match
  const [rs] = await db
    .select()
    .from(schema.requestShops)
    .where(
      and(
        eq(schema.requestShops.requestId, requestId!),
        eq(schema.requestShops.shopId, shopId!)
      )
    );

  const msg = await sendMessage(shop.telegramChatId, text, {
    replyToMessageId: rs?.telegramMessageId ?? undefined,
  });

  await db.insert(schema.messages).values({
    requestId: requestId!,
    shopId: shopId!,
    direction: "out",
    text,
    telegramMessageId: msg.message_id,
    createdAt: new Date(),
  });

  return NextResponse.json({ ok: true, telegramMessageId: msg.message_id });
}

function serialize<T extends { createdAt: Date | null }>(row: T) {
  return {
    ...row,
    createdAt: row.createdAt?.toISOString() ?? null,
  };
}
