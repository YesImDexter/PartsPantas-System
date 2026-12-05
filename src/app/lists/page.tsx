import { db, schema } from "@/db";
import ListsClient from "./ListsClient";

export const dynamic = "force-dynamic";

export default async function ListsPage() {
  const [makes, models, parts, categories] = await Promise.all([
    db.select().from(schema.carMakes).orderBy(schema.carMakes.name),
    db.select().from(schema.carModels).orderBy(schema.carModels.name),
    db.select().from(schema.parts).orderBy(schema.parts.name),
    db.select().from(schema.categories).orderBy(schema.categories.name),
  ]);

  const makeById = new Map(makes.map((m) => [m.id, m.name]));
  const categoryById = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <ListsClient
      makes={makes.map((m) => ({ id: m.id, name: m.name }))}
      models={models.map((m) => ({
        id: m.id,
        name: `${makeById.get(m.makeId) ?? "?"} ${m.name}`,
        yearFrom: m.yearFrom,
        yearTo: m.yearTo,
      }))}
      parts={parts.map((p) => ({
        id: p.id,
        name: p.name,
        category: categoryById.get(p.categoryId) ?? "?",
      }))}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
    />
  );
}
