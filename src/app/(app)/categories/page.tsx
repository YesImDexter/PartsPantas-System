import { db, schema } from "@/db";
import CategoriesClient from "./CategoriesClient";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const [categories, parts, shopCategories] = await Promise.all([
    db.select().from(schema.categories).orderBy(schema.categories.name),
    db.select().from(schema.parts),
    db.select().from(schema.shopCategories),
  ]);

  return (
    <CategoriesClient
      rows={categories.map((c) => ({
        id: c.id,
        name: c.name,
        partCount: parts.filter((p) => p.categoryId === c.id).length,
        shopCount: shopCategories.filter((s) => s.categoryId === c.id).length,
      }))}
    />
  );
}
