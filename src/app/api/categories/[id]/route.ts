import { NextRequest, NextResponse } from "next/server";
import { count, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { fail, parseId, readJson, type IdParams } from "@/lib/api";

export async function PATCH(request: NextRequest, { params }: IdParams) {
  const id = await parseId(params);
  if (!id) return fail("Invalid id");
  const body = await readJson<{ name?: string }>(request);
  const name = body?.name?.trim();
  if (!name) return fail("Name is required");

  const [clash] = await db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.name, name));
  if (clash && clash.id !== id) return fail("A category with that name exists", 409);

  const [row] = await db
    .update(schema.categories)
    .set({ name })
    .where(eq(schema.categories.id, id))
    .returning();
  if (!row) return fail("Category not found", 404);
  return NextResponse.json({ category: row });
}

export async function DELETE(_request: NextRequest, { params }: IdParams) {
  const id = await parseId(params);
  if (!id) return fail("Invalid id");

  const [[parts], [requests]] = await Promise.all([
    db.select({ n: count() }).from(schema.parts).where(eq(schema.parts.categoryId, id)),
    db
      .select({ n: count() })
      .from(schema.requests)
      .where(eq(schema.requests.categoryId, id)),
  ]);
  if (parts.n > 0) {
    return fail(`${parts.n} part${parts.n === 1 ? "" : "s"} still use this category.`, 409);
  }
  if (requests.n > 0) {
    return fail("Past requests use this category, so it can't be deleted.", 409);
  }

  await db.delete(schema.shopCategories).where(eq(schema.shopCategories.categoryId, id));
  const [row] = await db
    .delete(schema.categories)
    .where(eq(schema.categories.id, id))
    .returning();
  if (!row) return fail("Category not found", 404);
  return NextResponse.json({ ok: true });
}
