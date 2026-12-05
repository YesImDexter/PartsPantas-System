import { NextRequest, NextResponse } from "next/server";
import { db, schema } from "@/db";
import { and, eq } from "drizzle-orm";
import { sendMessage } from "@/lib/telegram";
import { renderMessage } from "@/lib/templateStore";
import { alertOwner, requestLink } from "@/lib/ownerAlerts";
import { formatPrice } from "@/lib/price";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string }> };

type SubmitBody = {
  inStock?: boolean;
  price?: string;
  conditionNote?: string;
  pickupNote?: string;
};

// Public endpoint behind the unguessable form token: saves a shop's quote,
// alerts the owner and confirms to the shop. Other shops' data is never
// returned here.
export async function POST(request: NextRequest, { params }: Params) {
  const { token } = await params;

  const [rs] = await db
    .select()
    .from(schema.requestShops)
    .where(eq(schema.requestShops.formToken, token));
  if (!rs) {
    return NextResponse.json({ error: "This form link is not valid." }, { status: 404 });
  }

  const [req] = await db
    .select()
    .from(schema.requests)
    .where(eq(schema.requests.id, rs.requestId));
  if (!req) {
    return NextResponse.json({ error: "This form link is not valid." }, { status: 404 });
  }
  if (req.status !== "open") {
    return NextResponse.json(
      { error: "This request is already ordered or closed. No further quotes are accepted." },
      { status: 409 }
    );
  }

  const [shop] = await db.select().from(schema.shops).where(eq(schema.shops.id, rs.shopId));

  let body: SubmitBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }

  const inStock = body.inStock === true;
  let priceSen: number | null = null;
  if (inStock) {
    const raw = body.price?.trim() ?? "";
    if (!/^\d+(\.\d{1,2})?$/.test(raw) || Number(raw) <= 0) {
      return NextResponse.json(
        { error: "Enter a valid price in RM, for example 180 or 180.50." },
        { status: 400 }
      );
    }
    priceSen = Math.round(Number(raw) * 100);
  }

  const conditionNote = body.conditionNote?.trim() || null;
  const pickupNote = body.pickupNote?.trim() || null;
  const rawText = inStock
    ? `Web form: in stock, ${formatPrice(priceSen)}${conditionNote ? `, ${conditionNote}` : ""}`
    : "Web form: no stock";

  // one quote per shop per request: resubmitting updates it
  const [existing] = await db
    .select()
    .from(schema.quotes)
    .where(
      and(
        eq(schema.quotes.requestId, rs.requestId),
        eq(schema.quotes.shopId, rs.shopId)
      )
    );
  if (existing) {
    await db
      .update(schema.quotes)
      .set({ priceSen, rawText, conditionNote, pickupNote, createdAt: new Date() })
      .where(eq(schema.quotes.id, existing.id));
  } else {
    await db.insert(schema.quotes).values({
      requestId: rs.requestId,
      shopId: rs.shopId,
      priceSen,
      rawText,
      conditionNote,
      pickupNote,
      createdAt: new Date(),
    });
  }

  await db
    .update(schema.requestShops)
    .set({
      status: inStock ? "form_quoted" : "no_stock",
      submittedAt: new Date(),
    })
    .where(eq(schema.requestShops.id, rs.id));

  // same alert the bot sends for a chat quote, so the owner sees both alike
  let partName = req.partText ?? "part";
  if (!req.partText && req.partId !== null) {
    const [part] = await db
      .select()
      .from(schema.parts)
      .where(eq(schema.parts.id, req.partId));
    partName = part?.name ?? "part";
  }
  const vars = {
    car: req.makeName,
    model: req.modelName,
    year: String(req.year),
    part: partName.toLowerCase(),
    link: requestLink(req.id),
    shop: shop?.name ?? "Shop",
    reply: rawText,
    price: inStock ? formatPrice(priceSen) : "",
  };
  if (inStock) {
    await alertOwner("shop_reply", "owner_quote", vars);
  } else {
    await alertOwner("shop_reply", "owner_no_stock", vars);
  }

  // confirm to the shop on Telegram (best effort: the quote is saved anyway)
  if (shop?.telegramChatId != null && inStock) {
    try {
      await sendMessage(
        shop.telegramChatId,
        await renderMessage("form_confirm", vars)
      );
    } catch (e) {
      console.error("form confirm message failed:", e);
    }
  }

  return NextResponse.json({ ok: true, inStock });
}

export async function GET(_request: NextRequest, { params }: Params) {
  const { token } = await params;
  const [rs] = await db
    .select()
    .from(schema.requestShops)
    .where(eq(schema.requestShops.formToken, token));
  if (!rs) {
    return NextResponse.json({ error: "This form link is not valid." }, { status: 404 });
  }
  return NextResponse.json({ status: rs.status });
}
