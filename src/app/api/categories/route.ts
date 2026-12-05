import { NextResponse } from "next/server";
import { db, schema } from "@/db";

export async function GET() {
  const rows = await db
    .select({ id: schema.categories.id, name: schema.categories.name })
    .from(schema.categories)
    .orderBy(schema.categories.name);
  return NextResponse.json({ categories: rows });
}
