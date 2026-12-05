import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { fail, isYear, parseId, readJson, type IdParams } from "@/lib/api";

type Body = { name?: string; makeId?: number; yearFrom?: number; yearTo?: number };

export async function PATCH(request: NextRequest, { params }: IdParams) {
  const id = await parseId(params);
  if (!id) return fail("Invalid id");
  const body = await readJson<Body>(request);
  if (!body) return fail("Invalid request");

  const updates: Partial<typeof schema.carModels.$inferInsert> = {};
  if (body.name !== undefined) {
    const name = body.name.trim();
    if (!name) return fail("Name is required");
    updates.name = name;
  }
  if (body.makeId !== undefined) {
    if (!Number.isInteger(body.makeId)) return fail("Invalid manufacturer");
    const [make] = await db
      .select()
      .from(schema.carMakes)
      .where(eq(schema.carMakes.id, body.makeId));
    if (!make) return fail("Manufacturer not found", 404);
    updates.makeId = body.makeId;
  }
  if (body.yearFrom !== undefined) {
    if (!isYear(body.yearFrom)) return fail("Invalid start year");
    updates.yearFrom = body.yearFrom;
  }
  if (body.yearTo !== undefined) {
    if (!isYear(body.yearTo)) return fail("Invalid end year");
    updates.yearTo = body.yearTo;
  }

  const [current] = await db
    .select()
    .from(schema.carModels)
    .where(eq(schema.carModels.id, id));
  if (!current) return fail("Model not found", 404);
  if ((updates.yearFrom ?? current.yearFrom) > (updates.yearTo ?? current.yearTo)) {
    return fail("Start year must be before end year");
  }

  if (Object.keys(updates).length === 0) return NextResponse.json({ model: current });
  const [row] = await db
    .update(schema.carModels)
    .set(updates)
    .where(eq(schema.carModels.id, id))
    .returning();
  return NextResponse.json({ model: row });
}

export async function DELETE(_request: NextRequest, { params }: IdParams) {
  const id = await parseId(params);
  if (!id) return fail("Invalid id");
  // Requests store the model name as text, so deleting a model keeps history intact.
  const [row] = await db
    .delete(schema.carModels)
    .where(eq(schema.carModels.id, id))
    .returning();
  if (!row) return fail("Model not found", 404);
  return NextResponse.json({ ok: true });
}
