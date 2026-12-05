import { NextRequest, NextResponse } from "next/server";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import crypto from "node:crypto";

export async function GET() {
  const rows = await db
    .select({
      id: schema.shops.id,
      name: schema.shops.name,
      phone: schema.shops.phone,
      telegramChatId: schema.shops.telegramChatId,
      joinCode: schema.shops.joinCode,
      active: schema.shops.active,
      createdAt: schema.shops.createdAt,
    })
    .from(schema.shops)
    .orderBy(schema.shops.name);
  return NextResponse.json({ shops: rows });
}

export async function POST(request: NextRequest) {
  let body: {
    name?: string;
    phone?: string;
    categoryIds?: number[];
    active?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const name = body.name?.trim();
  if (!name) {
    return NextResponse.json({ error: "Shop name is required" }, { status: 400 });
  }

  const [shop] = await db
    .insert(schema.shops)
    .values({
      name,
      phone: body.phone?.trim() || null,
      joinCode: crypto.randomBytes(6).toString("hex"),
      active: body.active ?? true,
      createdAt: new Date(),
    })
    .returning();

  if (Array.isArray(body.categoryIds) && body.categoryIds.length > 0) {
    await db
      .insert(schema.shopCategories)
      .values(body.categoryIds.map((categoryId) => ({ shopId: shop.id, categoryId })))
      .onConflictDoNothing();
  }

  return NextResponse.json({ shop }, { status: 201 });
}
