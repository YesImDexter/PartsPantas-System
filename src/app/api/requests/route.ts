import { NextRequest, NextResponse } from "next/server";
import { db, schema } from "@/db";
import { desc, eq, inArray } from "drizzle-orm";
import { sendMessage } from "@/lib/telegram";
import { getTemplateBody } from "@/lib/templateStore";
import { renderTemplate } from "@/lib/templates";
import { createFormToken, quoteFormUrl } from "@/lib/formTokens";

export const dynamic = "force-dynamic";

type CreateBody = {
  makeId?: number;
  modelId?: number;
  year?: number;
  categoryId?: number;
  partId?: number | null;
  partText?: string | null;
  note?: string | null;
  shopIds?: number[];
};

export async function GET() {
  const rows = await db
    .select()
    .from(schema.requests)
    .orderBy(desc(schema.requests.id))
    .limit(50);
  return NextResponse.json({ requests: rows });
}

export async function POST(request: NextRequest) {
  let body: CreateBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const makeId = body.makeId;
  const modelId = body.modelId;
  const year = body.year;
  const categoryId = body.categoryId;
  if (
    !Number.isInteger(makeId) ||
    !Number.isInteger(modelId) ||
    !Number.isInteger(year) ||
    !Number.isInteger(categoryId)
  ) {
    return NextResponse.json(
      { error: "makeId, modelId, year and categoryId are required" },
      { status: 400 }
    );
  }

  const [make] = await db.select().from(schema.carMakes).where(eq(schema.carMakes.id, makeId!));
  const [model] = await db.select().from(schema.carModels).where(eq(schema.carModels.id, modelId!));
  const [category] = await db.select().from(schema.categories).where(eq(schema.categories.id, categoryId!));
  if (!make || !model || !category) {
    return NextResponse.json({ error: "Unknown manufacturer, model or category" }, { status: 400 });
  }

  // part: either a known part id or free text ("Other")
  let partName: string;
  if (body.partId != null) {
    const [part] = await db.select().from(schema.parts).where(eq(schema.parts.id, body.partId));
    if (!part) {
      return NextResponse.json({ error: "Unknown part" }, { status: 400 });
    }
    partName = part.name;
  } else {
    partName = body.partText?.trim() ?? "";
    if (!partName) {
      return NextResponse.json(
        { error: "Choose a part or type the part name" },
        { status: 400 }
      );
    }
  }

  const shopIds = body.shopIds ?? [];
  if (shopIds.length === 0) {
    return NextResponse.json(
      { error: "Select at least one shop" },
      { status: 400 }
    );
  }
  const shops = await db.select().from(schema.shops).where(inArray(schema.shops.id, shopIds));
  const sendable = shops.filter((s) => s.telegramChatId !== null);
  if (sendable.length === 0) {
    return NextResponse.json(
      { error: "None of the selected shops are connected on Telegram" },
      { status: 400 }
    );
  }

  // names are stored as snapshots on the request
  const [created] = await db
    .insert(schema.requests)
    .values({
      makeName: make.name,
      modelName: model.name,
      year: year!,
      partId: body.partId ?? null,
      // always keep the name, so lists and messages never need a lookup
      partText: partName,
      categoryId: categoryId!,
      note: body.note ?? null,
      status: "open",
      createdAt: new Date(),
    })
    .returning();

  const [requestBody, noStockLabel] = await Promise.all([
    getTemplateBody("request"),
    getTemplateBody("no_stock_button"),
  ]);

  for (const shop of sendable) {
    const [rs] = await db
      .insert(schema.requestShops)
      .values({
        requestId: created.id,
        shopId: shop.id,
        formToken: createFormToken(),
        status: "sent",
        createdAt: new Date(),
      })
      .returning();

    const requestText = renderTemplate(requestBody, {
      car: created.makeName,
      model: created.modelName,
      year: String(created.year),
      part: partName.toLowerCase(),
      note: created.note,
      shop: shop.name,
      form_url: quoteFormUrl(rs.formToken),
    });

    try {
      const msg = await sendMessage(shop.telegramChatId!, requestText, {
        replyMarkup: {
          inline_keyboard: [
            [
              {
                text: noStockLabel,
                callback_data: `nostock:${created.id}`,
              },
            ],
          ],
        },
      });
      await db
        .update(schema.requestShops)
        .set({ telegramMessageId: msg.message_id })
        .where(eq(schema.requestShops.id, rs.id));
      await db.insert(schema.messages).values({
        requestId: created.id,
        shopId: shop.id,
        direction: "out",
        text: requestText,
        telegramMessageId: msg.message_id,
        createdAt: new Date(),
      });
    } catch (e) {
      console.error(`send to shop ${shop.id} failed:`, e);
      await db
        .update(schema.requestShops)
        .set({ status: "failed" })
        .where(eq(schema.requestShops.id, rs.id));
    }
  }

  return NextResponse.json({ request: created }, { status: 201 });
}
