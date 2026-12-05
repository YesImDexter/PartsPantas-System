import { db, schema } from "../src/db";
import { eq, inArray } from "drizzle-orm";
import crypto from "node:crypto";

const YEAR_FROM = 2005;
const YEAR_TO = 2026;

async function main() {
  // Categories
  const categoryNames = [
    "Engine parts",
    "Brakes and suspension",
    "Electrical",
    "Body and accessories",
    "Paint",
  ];
  for (const name of categoryNames) {
    await db
      .insert(schema.categories)
      .values({ name })
      .onConflictDoNothing();
  }
  const cats = await db.select().from(schema.categories);
  const catId = (name: string) => cats.find((c) => c.name === name)!.id;

  // Car makes and models
  const cars: Record<string, string[]> = {
    Perodua: ["Myvi", "Axia", "Bezza", "Alza", "Aruz"],
    Proton: ["Saga", "Persona", "Iriz", "X50", "X70"],
    Honda: ["City", "Civic"],
    Toyota: ["Vios", "Hilux"],
    Nissan: ["Almera"],
  };
  for (const [make, models] of Object.entries(cars)) {
    let existing = await db
      .select()
      .from(schema.carMakes)
      .where(eq(schema.carMakes.name, make));
    if (existing.length === 0) {
      await db.insert(schema.carMakes).values({ name: make });
      existing = await db
        .select()
        .from(schema.carMakes)
        .where(eq(schema.carMakes.name, make));
    }
    const makeId = existing[0].id;
    for (const model of models) {
      const found = await db
        .select()
        .from(schema.carModels)
        .where(eq(schema.carModels.name, model));
      if (found.length === 0) {
        await db
          .insert(schema.carModels)
          .values({ makeId, name: model, yearFrom: YEAR_FROM, yearTo: YEAR_TO });
      }
    }
  }

  // Parts
  const partsByCategory: Record<string, string[]> = {
    "Engine parts": [
      "Air filter",
      "Oil filter",
      "Spark plug",
      "Timing belt",
      "Water pump",
      "Radiator",
      "Engine mounting",
    ],
    "Brakes and suspension": ["Brake pads", "Brake disc", "Absorber", "Lower arm"],
    Electrical: ["Battery", "Alternator", "Starter motor", "Headlamp"],
    "Body and accessories": ["Front bumper", "Rear bumper", "Side mirror", "Bonnet"],
    Paint: ["Touch-up paint (by colour code)"],
  };
  for (const [category, partNames] of Object.entries(partsByCategory)) {
    for (const name of partNames) {
      const existing = await db
        .select()
        .from(schema.parts)
        .where(eq(schema.parts.name, name));
      if (existing.length === 0) {
        await db.insert(schema.parts).values({ name, categoryId: catId(category) });
      }
    }
  }

  // Sample shops
  const sampleShops = [
    { name: "Kedai Spare Part Abu", phone: "012-3456789", categories: ["Engine parts", "Brakes and suspension"] },
    { name: "Auto Bahagian Sentosa", phone: "013-9876543", categories: ["Electrical", "Body and accessories"] },
    { name: "Pantas Parts Enterprise", phone: null, categories: ["Engine parts", "Paint", "Body and accessories"] },
  ];
  for (const shop of sampleShops) {
    const existing = await db
      .select()
      .from(schema.shops)
      .where(eq(schema.shops.name, shop.name));
    if (existing.length > 0) continue;
    const [inserted] = await db
      .insert(schema.shops)
      .values({
        name: shop.name,
        phone: shop.phone,
        joinCode: crypto.randomBytes(6).toString("hex"),
        active: true,
        createdAt: new Date(),
      })
      .returning();
    const ids = shop.categories.map((c) => catId(c));
    await db
      .insert(schema.shopCategories)
      .values(ids.map((categoryId) => ({ shopId: inserted.id, categoryId })))
      .onConflictDoNothing();
  }

  console.log("Seed done.");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
