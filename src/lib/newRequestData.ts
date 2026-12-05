import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { NewRequestData } from "@/components/NewRequestForm";

export async function getNewRequestData(): Promise<NewRequestData> {
  const [makes, models, parts, categories, shops, shopCategories] = await Promise.all([
    db.select().from(schema.carMakes).orderBy(schema.carMakes.name),
    db.select().from(schema.carModels).orderBy(schema.carModels.name),
    db.select().from(schema.parts).orderBy(schema.parts.name),
    db.select().from(schema.categories).orderBy(schema.categories.name),
    db.select().from(schema.shops).where(eq(schema.shops.active, true)).orderBy(schema.shops.name),
    db.select().from(schema.shopCategories),
  ]);

  return {
    makes: makes.map((m) => ({ id: m.id, name: m.name })),
    models,
    parts: parts.map((p) => ({ id: p.id, name: p.name, categoryId: p.categoryId })),
    categories: categories.map((c) => ({ id: c.id, name: c.name })),
    shops: shops.map((s) => ({
      id: s.id,
      name: s.name,
      telegramChatId: s.telegramChatId,
      categoryIds: shopCategories.filter((sc) => sc.shopId === s.id).map((sc) => sc.categoryId),
    })),
  };
}
