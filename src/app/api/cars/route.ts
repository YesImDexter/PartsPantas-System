import { NextRequest, NextResponse } from "next/server";
import { db, schema } from "@/db";
import { parsePartDetails, type PartDetailsInput } from "@/lib/partDetails";
import { eq } from "drizzle-orm";

// Manufacturers, models and parts for the request form dropdowns, plus the add forms
// on the /cars, /models and /parts pages.
export async function GET() {
  const [makes, models, parts] = await Promise.all([
    db.select().from(schema.carMakes).orderBy(schema.carMakes.name),
    db.select().from(schema.carModels).orderBy(schema.carModels.name),
    db.select().from(schema.parts).orderBy(schema.parts.name),
  ]);
  const categories = await db
    .select({ id: schema.categories.id, name: schema.categories.name })
    .from(schema.categories)
    .orderBy(schema.categories.name);
  return NextResponse.json({ makes, models, parts, categories });
}

type CreateBody = {
  kind?: "make" | "model" | "part";
  name?: string;
  makeId?: number;
  categoryId?: number;
  yearFrom?: number;
  yearTo?: number;
} & PartDetailsInput;

export async function POST(request: NextRequest) {
  let body: CreateBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const name = body.name?.trim();
  if (!name) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  switch (body.kind) {
    case "make": {
      const [row] = await db
        .insert(schema.carMakes)
        .values({ name })
        .returning();
      return NextResponse.json({ make: row }, { status: 201 });
    }
    case "model": {
      if (!Number.isInteger(body.makeId)) {
        return NextResponse.json({ error: "makeId is required" }, { status: 400 });
      }
      const [make] = await db
        .select()
        .from(schema.carMakes)
        .where(eq(schema.carMakes.id, body.makeId!));
      if (!make) {
        return NextResponse.json({ error: "Manufacturer not found" }, { status: 404 });
      }
      const [row] = await db
        .insert(schema.carModels)
        .values({
          makeId: body.makeId!,
          name,
          yearFrom: body.yearFrom ?? 2005,
          yearTo: body.yearTo ?? 2026,
        })
        .returning();
      return NextResponse.json({ model: row }, { status: 201 });
    }
    case "part": {
      if (!Number.isInteger(body.categoryId)) {
        return NextResponse.json({ error: "categoryId is required" }, { status: 400 });
      }
      const [category] = await db
        .select()
        .from(schema.categories)
        .where(eq(schema.categories.id, body.categoryId!));
      if (!category) {
        return NextResponse.json({ error: "Category not found" }, { status: 404 });
      }
      const parsed = await parsePartDetails(body);
      if ("error" in parsed) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }
      const [row] = await db
        .insert(schema.parts)
        .values({ name, categoryId: body.categoryId!, ...parsed.details })
        .returning();
      return NextResponse.json({ part: row }, { status: 201 });
    }
    default:
      return NextResponse.json(
        { error: "kind must be make, model or part" },
        { status: 400 }
      );
  }
}
