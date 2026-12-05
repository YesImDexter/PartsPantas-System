import { db, schema } from "@/db";
import PartsClient from "./PartsClient";

export const dynamic = "force-dynamic";

export default async function PartsPage() {
  const [parts, categories] = await Promise.all([
    db.select().from(schema.parts).orderBy(schema.parts.partNumber, schema.parts.name),
    db.select().from(schema.categories).orderBy(schema.categories.name),
  ]);
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <PartsClient
      categories={categories.map((c) => ({ value: c.id, label: c.name }))}
      rows={parts.map((p) => ({
        id: p.id,
        name: p.name,
        partNumber: p.partNumber,
        brand: p.brand,
        typicalPriceSen: p.typicalPriceSen,
        categoryId: p.categoryId,
        categoryName: categoryName.get(p.categoryId) ?? "?",
      }))}
    />
  );
}
