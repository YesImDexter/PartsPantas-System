import { NextRequest, NextResponse } from "next/server";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const shopId = Number(id);
  if (!Number.isInteger(shopId)) {
    return NextResponse.json({ error: "Invalid shop id" }, { status: 400 });
  }

  const [shop] = await db.select().from(schema.shops).where(eq(schema.shops.id, shopId));
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  const categoryRows = await db
    .select({ categoryId: schema.shopCategories.categoryId })
    .from(schema.shopCategories)
    .where(eq(schema.shopCategories.shopId, shopId));

  return NextResponse.json({
    shop,
    categoryIds: categoryRows.map((r) => r.categoryId),
  });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const shopId = Number(id);
  if (!Number.isInteger(shopId)) {
    return NextResponse.json({ error: "Invalid shop id" }, { status: 400 });
  }

  let body: {
    name?: string;
    phone?: string | null;
    categoryIds?: number[];
    active?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const updates: Partial<typeof schema.shops.$inferInsert> = {};
  if (body.name !== undefined) {
    const name = body.name.trim();
    if (!name) {
      return NextResponse.json({ error: "Shop name is required" }, { status: 400 });
    }
    updates.name = name;
  }
  if (body.phone !== undefined) {
    updates.phone = body.phone?.trim() || null;
  }
  if (body.active !== undefined) {
    updates.active = body.active;
  }

  if (Object.keys(updates).length > 0) {
    await db.update(schema.shops).set(updates).where(eq(schema.shops.id, shopId));
  }

  if (Array.isArray(body.categoryIds)) {
    await db
      .delete(schema.shopCategories)
      .where(eq(schema.shopCategories.shopId, shopId));
    if (body.categoryIds.length > 0) {
      await db
        .insert(schema.shopCategories)
        .values(body.categoryIds.map((categoryId) => ({ shopId, categoryId })))
        .onConflictDoNothing();
    }
  }

  const [shop] = await db.select().from(schema.shops).where(eq(schema.shops.id, shopId));
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }
  return NextResponse.json({ shop });
}
