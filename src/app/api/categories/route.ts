import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { fail, readJson } from "@/lib/api";

export async function GET() {
  const rows = await db
    .select({ id: schema.categories.id, name: schema.categories.name })
    .from(schema.categories)
    .orderBy(schema.categories.name);
  return NextResponse.json({ categories: rows });
}

export async function POST(request: NextRequest) {
  const body = await readJson<{ name?: string }>(request);
  const name = body?.name?.trim();
  if (!name) return fail("Name is required");

  const [clash] = await db
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.name, name));
  if (clash) return fail("A category with that name exists", 409);

  const [row] = await db.insert(schema.categories).values({ name }).returning();
  return NextResponse.json({ category: row }, { status: 201 });
}
