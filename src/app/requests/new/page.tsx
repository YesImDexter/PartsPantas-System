import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import NewRequestClient from "./NewRequestClient";

export const dynamic = "force-dynamic";

export default async function NewRequestPage() {
  const [makes, models, parts, shops, shopCategories] = await Promise.all([
    db.select().from(schema.carMakes).orderBy(schema.carMakes.name),
    db.select().from(schema.carModels).orderBy(schema.carModels.name),
    db.select().from(schema.parts).orderBy(schema.parts.name),
    db.select().from(schema.shops).where(eq(schema.shops.active, true)).orderBy(schema.shops.name),
    db.select().from(schema.shopCategories),
  ]);

  return (
    <NewRequestClient
      makes={makes}
      models={models}
      parts={parts}
      shops={shops.map((s) => ({
        id: s.id,
        name: s.name,
        telegramChatId: s.telegramChatId,
        categoryIds: shopCategories
          .filter((sc) => sc.shopId === s.id)
          .map((sc) => sc.categoryId),
      }))}
    />
  );
}
