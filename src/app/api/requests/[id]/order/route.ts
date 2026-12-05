import { NextRequest, NextResponse } from "next/server";
import { db, schema } from "@/db";
import { and, eq, ne } from "drizzle-orm";
import { sendMessage } from "@/lib/telegram";
import { formatPrice } from "@/lib/price";
import { renderMessage } from "@/lib/templateStore";
import { alertOwner, requestLink } from "@/lib/ownerAlerts";
import { formatPickup, formatPickupDate, formatPickupTime } from "@/lib/templates";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

// Choose a quote: mark it, close the request as ordered, notify the shop.
export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const requestId = Number(id);
  if (!Number.isInteger(requestId)) {
    return NextResponse.json({ error: "Invalid request id" }, { status: 400 });
  }

  let body: { quoteId?: number; pickupDate?: string | null; pickupTime?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const quoteId = body.quoteId;
  if (!Number.isInteger(quoteId)) {
    return NextResponse.json({ error: "quoteId is required" }, { status: 400 });
  }

  // optional pickup: "YYYY-MM-DD" and/or "HH:MM"
  const pickupDate = body.pickupDate?.trim() || null;
  const pickupTime = body.pickupTime?.trim() || null;
  if (pickupDate && !/^\d{4}-\d{2}-\d{2}$/.test(pickupDate)) {
    return NextResponse.json({ error: "Invalid pickup date" }, { status: 400 });
  }
  if (pickupTime && !/^\d{2}:\d{2}$/.test(pickupTime)) {
    return NextResponse.json({ error: "Invalid pickup time" }, { status: 400 });
  }

  const [quote] = await db
    .select()
    .from(schema.quotes)
    .where(eq(schema.quotes.id, quoteId!));
  if (!quote || quote.requestId !== requestId) {
    return NextResponse.json({ error: "Quote not found" }, { status: 404 });
  }

  const [req] = await db
    .select()
    .from(schema.requests)
    .where(eq(schema.requests.id, requestId));
  if (!req) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }
  if (req.status !== "open") {
    return NextResponse.json(
      { error: "This request is already ordered or closed" },
      { status: 400 }
    );
  }

  await db.update(schema.quotes).set({ isChosen: true }).where(eq(schema.quotes.id, quoteId!));
  // keep other quotes unchosen if data ever gets inconsistent
  await db
    .update(schema.quotes)
    .set({ isChosen: false })
    .where(and(eq(schema.quotes.requestId, requestId), ne(schema.quotes.id, quoteId!)));
  await db
    .update(schema.requests)
    .set({ status: "ordered", pickupDate, pickupTime })
    .where(eq(schema.requests.id, requestId));

  let partName = req.partText ?? "part";
  if (!req.partText && req.partId !== null) {
    const [part] = await db.select().from(schema.parts).where(eq(schema.parts.id, req.partId));
    if (part) partName = part.name;
  }
  const [shop] = await db
    .select()
    .from(schema.shops)
    .where(eq(schema.shops.id, quote.shopId));

  const orderVars = {
    car: req.makeName,
    model: req.modelName,
    year: String(req.year),
    part: partName.toLowerCase(),
    price: formatPrice(quote.priceSen),
    shop: shop?.name,
    pickup: formatPickup(pickupDate, pickupTime),
    pickup_date: formatPickupDate(pickupDate),
    pickup_time: formatPickupTime(pickupTime),
  };
  const confirmText = await renderMessage("order_confirm", orderVars);
  if (shop?.telegramChatId !== null && shop) {
    try {
      await sendMessage(shop.telegramChatId!, confirmText);
      await db.insert(schema.messages).values({
        requestId,
        shopId: quote.shopId,
        direction: "out",
        text: confirmText,
        createdAt: new Date(),
      });
    } catch (e) {
      console.error("order confirm send failed:", e);
    }
  }

  await alertOwner("order", "owner_order", { ...orderVars, link: requestLink(requestId) });

  return NextResponse.json({ ok: true });
}
