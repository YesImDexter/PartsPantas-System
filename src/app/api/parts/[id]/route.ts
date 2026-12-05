import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { fail, parseId, readJson, type IdParams } from "@/lib/api";
import { parsePartDetails, type PartDetailsInput } from "@/lib/partDetails";

export async function PATCH(request: NextRequest, { params }: IdParams) {
  const id = await parseId(params);
  if (!id) return fail("Invalid id");
  const body = await readJson<{ name?: string; categoryId?: number } & PartDetailsInput>(request);
  if (!body) return fail("Invalid request");

  const updates: Partial<typeof schema.parts.$inferInsert> = {};
  if (body.name !== undefined) {
    const name = body.name.trim();
    if (!name) return fail("Name is required");
    updates.name = name;
  }
  if (body.categoryId !== undefined) {
    if (!Number.isInteger(body.categoryId)) return fail("Invalid category");
    const [category] = await db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.id, body.categoryId));
    if (!category) return fail("Category not found", 404);
    updates.categoryId = body.categoryId;
  }
  const parsed = await parsePartDetails(body, id);
  if ("error" in parsed) return fail(parsed.error);
  Object.assign(updates, parsed.details);
  if (Object.keys(updates).length === 0) return fail("Nothing to update");

  const [row] = await db
    .update(schema.parts)
    .set(updates)
    .where(eq(schema.parts.id, id))
    .returning();
  if (!row) return fail("Part not found", 404);
  return NextResponse.json({ part: row });
}

export async function DELETE(_request: NextRequest, { params }: IdParams) {
  const id = await parseId(params);
  if (!id) return fail("Invalid id");
  // Old requests keep the part name in partText, so their history still reads fine.
  const [row] = await db
    .delete(schema.parts)
    .where(eq(schema.parts.id, id))
    .returning();
  if (!row) return fail("Part not found", 404);
  return NextResponse.json({ ok: true });
}
