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

  const [row] = await db
    .update(schema.carMakes)
    .set({ name })
    .where(eq(schema.carMakes.id, id))
    .returning();
  if (!row) return fail("Manufacturer not found", 404);
  return NextResponse.json({ make: row });
}

export async function DELETE(_request: NextRequest, { params }: IdParams) {
  const id = await parseId(params);
  if (!id) return fail("Invalid id");

  const [{ n }] = await db
    .select({ n: count() })
    .from(schema.carModels)
    .where(eq(schema.carModels.makeId, id));
  if (n > 0) {
    return fail(
      `${n} model${n === 1 ? "" : "s"} still belong to this manufacturer. Delete or move them first.`,
      409
    );
  }

  const [row] = await db
    .delete(schema.carMakes)
    .where(eq(schema.carMakes.id, id))
    .returning();
  if (!row) return fail("Manufacturer not found", 404);
  return NextResponse.json({ ok: true });
}
