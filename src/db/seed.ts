import { eq, sql } from "drizzle-orm";
import crypto from "node:crypto";
import { db, schema } from "./index";

type SeedShop = {
  name: string;
  contact?: string | null;
  phone: string | null;
  categories: string[];
};

// Sample shops: friends who help test the Telegram flow.
const SAMPLE_SHOPS: SeedShop[] = [
  { name: "Kedai Spare Part Abu", contact: "Naim", phone: "011-2606 1103", categories: ["Engine parts", "Brakes and suspension"] },
  { name: "Auto Bahagian Sentosa", contact: "Dexter", phone: "012-885 0435", categories: ["Electrical", "Body and accessories"] },
  { name: "Pantas Parts Enterprise", contact: "Casey", phone: "012-620 2606", categories: ["Engine parts", "Paint", "Body and accessories"] },
  { name: "Bengkel Parts Jaya", contact: "Dylan", phone: "017-816 9734", categories: ["Electrical", "Brakes and suspension"] },
  // placeholder shop with no contact yet
  { name: "Syarikat Alat Ganti Maju", phone: null, categories: ["Engine parts", "Electrical", "Paint"] },
];

const YEAR_FROM = 2005;
const YEAR_TO = 2026;

// Sample data. Safe to re-run: it only adds rows that are missing.
export async function seed() {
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

  // Sample shops. A shop already in the database under its plain name (or
  // with a different contact) is updated in place, so its Telegram
  // connection and history are kept.
  for (const shop of SAMPLE_SHOPS) {
    const name = shop.contact ? `${shop.name} (${shop.contact})` : shop.name;
    const all = await db.select().from(schema.shops);
    const existing =
      all.find((s) => s.name === name) ??
      all.find((s) => s.name === shop.name || s.name.startsWith(`${shop.name} (`));
    if (existing) {
      if (existing.name !== name || existing.phone !== shop.phone) {
        await db
          .update(schema.shops)
          .set({ name, phone: shop.phone })
          .where(eq(schema.shops.id, existing.id));
      }
      continue;
    }
    const [inserted] = await db
      .insert(schema.shops)
      .values({
        name,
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
}

// Deletes every row in every table, children first so foreign keys hold,
// and restarts the id counters at 1.
export async function wipeAll() {
  await db.batch([
    db.delete(schema.messages),
    db.delete(schema.quotes),
    db.delete(schema.requestShops),
    db.delete(schema.requests),
    db.delete(schema.shopCategories),
    db.delete(schema.shops),
    db.delete(schema.parts),
    db.delete(schema.carModels),
    db.delete(schema.carMakes),
    db.delete(schema.categories),
  ]);
  try {
    await db.run(sql`DELETE FROM sqlite_sequence`);
  } catch {
    // sqlite_sequence only exists once an autoincrement table has had rows
  }
}

export async function cleanSeed() {
  await wipeAll();
  await seed();
}
